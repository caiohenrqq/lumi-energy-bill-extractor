import { AppConfigService } from '@core/config/app/app-config.service';
import { buildErrorLog } from '@core/logger/log-error';
import { capLogArray, sanitizeLogString } from '@core/logger/log-sanitizer';
import { RequestContextService } from '@core/request-context/request-context.service';
import {
	BILLS_LLM_EXTRACTOR,
	type BillsLlmExtractorPort,
} from '@modules/bills/application/ports/bills-llm-extractor.port';
import {
	BILLS_REPOSITORY,
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { BillDerivedMetricsCalculator } from '@modules/bills/domain/bill-derived-metrics';
import { BillLlmExtraction } from '@modules/bills/domain/bill-llm-extraction';
import { detectPromptInjectionSignals } from '@modules/bills/domain/bill-llm-injection-signal';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { LLM_ATTEMPT_STATUS } from '@shared/constants/llm-attempt-status';
import { DomainError } from '@shared/domain-error';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class BillsProcessingService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_LLM_EXTRACTOR)
		private readonly billsLlmExtractor: BillsLlmExtractorPort,
		private readonly appConfig: AppConfigService,
		private readonly requestContext: RequestContextService,
		private readonly logger: PinoLogger,
	) {}

	async processPendingBill(
		bill: BillRecord,
		pdfBuffer: Buffer,
		options?: { startingAttemptNumber?: number },
	): Promise<BillRecord> {
		const requestId = this.requestContext.getRequestId();
		const startedAt = Date.now();
		const maxAttempts = this.appConfig.retryLlmIfError
			? this.appConfig.retryLlmMaxChances
			: 1;
		const startingAttemptNumber = options?.startingAttemptNumber ?? 1;
		const extractorIdentity = this.billsLlmExtractor.describe();
		this.logger.info(
			{
				event: 'bill.processing.started',
				requestId,
				billId: bill.id,
				sha256: bill.sha256,
				maxAttempts,
				provider: sanitizeLogString(extractorIdentity.provider),
				model: sanitizeLogString(extractorIdentity.model),
			},
			'Bill processing started.',
		);

		for (let index = 0; index < maxAttempts; index++) {
			const attempt = startingAttemptNumber + index;
			const attemptStartedAt = Date.now();
			let attemptProvider = extractorIdentity.provider;
			let attemptModel = extractorIdentity.model;
			let tokensInput: number | null = null;
			let tokensOutput: number | null = null;
			let rawResponseJson: unknown | null = null;

			try {
				this.logger.info(
					{
						event: 'llm.attempt.started',
						requestId,
						billId: bill.id,
						sha256: bill.sha256,
						attemptNumber: attempt,
						maxAttempts,
						operation: 'llm.extract',
						model: sanitizeLogString(attemptModel),
						provider: sanitizeLogString(attemptProvider),
					},
					'LLM extraction attempt started.',
				);

				const extraction = await this.billsLlmExtractor.extractFromPdf({
					pdf: pdfBuffer,
					filename: bill.originalFilename,
					mimeType: bill.mimeType ?? 'application/pdf',
				});
				const injectionSignals = detectPromptInjectionSignals({
					filename: bill.originalFilename,
					raw: extraction.raw,
				});
				if (injectionSignals.suspicious) {
					this.logger.warn(
						{
							event: 'llm.injection.suspected',
							requestId,
							billId: bill.id,
							sha256: bill.sha256,
							attemptNumber: attempt,
							maxAttempts,
							provider: sanitizeLogString(extraction.provider),
							model: sanitizeLogString(extraction.model),
							signalScore: injectionSignals.score,
							indicators: capLogArray(injectionSignals.indicators),
						},
						'Potential prompt injection signal detected in LLM output.',
					);
				}
				attemptProvider = extraction.provider;
				attemptModel = extraction.model;
				tokensInput = extraction.usage.inputTokens;
				tokensOutput = extraction.usage.outputTokens;
				rawResponseJson = extraction.parsed;

				const normalized = BillLlmExtraction.validateAndNormalize(
					extraction.parsed,
				);
				const derivedMetrics = BillDerivedMetricsCalculator.compute(
					normalized.normalized,
				);
				const durationMs = Date.now() - attemptStartedAt;

				await this.billsRepository.createLlmAttempt({
					billId: bill.id,
					attemptNumber: attempt,
					provider: attemptProvider,
					model: attemptModel,
					requestId,
					durationMs,
					tokensInput,
					tokensOutput,
					status: LLM_ATTEMPT_STATUS.SUCCESS,
					errorCode: null,
					errorMessage: null,
					rawResponseJson,
				});
				this.logger.info(
					{
						event: 'llm.attempt.completed',
						requestId,
						billId: bill.id,
						sha256: bill.sha256,
						attemptNumber: attempt,
						maxAttempts,
						provider: sanitizeLogString(attemptProvider),
						model: sanitizeLogString(attemptModel),
						durationMs,
						promptTokens: tokensInput,
						completionTokens: tokensOutput,
						status: LLM_ATTEMPT_STATUS.SUCCESS,
						operation: 'llm.extract',
					},
					'LLM attempt completed successfully.',
				);

				const processedBill = await this.billsRepository.markProcessingSuccess({
					billId: bill.id,
					customerNumber: normalized.customerNumber,
					referenceMonth: normalized.referenceMonth,
					referenceMonthDate: normalized.referenceMonthDate,
					extractedJson: normalized.extractedJson,
					energyConsumptionKwh: derivedMetrics.energyConsumptionKwh,
					compensatedEnergyKwh: derivedMetrics.compensatedEnergyKwh,
					totalAmountWithoutGdBrl: derivedMetrics.totalAmountWithoutGdBrl,
					gdSavingsBrl: derivedMetrics.gdSavingsBrl,
				});
				this.logger.info(
					{
						event: 'bill.processing.completed',
						requestId,
						billId: bill.id,
						sha256: bill.sha256,
						finalStatus: processedBill.status,
						durationMs: Date.now() - startedAt,
					},
					'Bill processing completed.',
				);
				this.logger.info(
					{
						event: 'metrics.derived',
						requestId,
						billId: bill.id,
						sha256: bill.sha256,
						fieldsUpdated: capLogArray([
							'energyConsumptionKwh',
							'compensatedEnergyKwh',
							'totalAmountWithoutGdBrl',
							'gdSavingsBrl',
						]),
					},
					'Derived metrics persisted.',
				);
				return processedBill;
			} catch (error) {
				const { code, message } = this.extractErrorCodeAndMessage(error);
				const durationMs = Date.now() - attemptStartedAt;

				await this.billsRepository.createLlmAttempt({
					billId: bill.id,
					attemptNumber: attempt,
					provider: attemptProvider,
					model: attemptModel,
					requestId,
					durationMs,
					tokensInput,
					tokensOutput,
					status: LLM_ATTEMPT_STATUS.FAILURE,
					errorCode: code,
					errorMessage: message,
					rawResponseJson,
				});

				this.logger.warn(
					{
						event: 'llm.attempt.fail',
						requestId,
						billId: bill.id,
						sha256: bill.sha256,
						attemptNumber: attempt,
						maxAttempts,
						provider: sanitizeLogString(attemptProvider),
						model: sanitizeLogString(attemptModel),
						durationMs,
						promptTokens: tokensInput,
						completionTokens: tokensOutput,
						status: LLM_ATTEMPT_STATUS.FAILURE,
						operation: 'llm.extract',
						...buildErrorLog(error, {
							includeStack: false,
							isOperational: true,
						}),
						errorCode: sanitizeLogString(code),
						errorMessage: sanitizeLogString(message),
					},
					'LLM attempt failed.',
				);

				if (index + 1 === maxAttempts) {
					await this.billsRepository.markProcessingFailure({
						billId: bill.id,
						errorCode: code,
						errorMessage: message,
					});
					this.logger.error(
						{
							event: 'bill.processing.failed',
							requestId,
							billId: bill.id,
							sha256: bill.sha256,
							finalStatus: 'FAILURE',
							durationMs: Date.now() - startedAt,
							...buildErrorLog(error, {
								includeStack: true,
								isOperational: true,
							}),
							errorCode: sanitizeLogString(code),
							errorMessage: sanitizeLogString(message),
						},
						'Bill processing failed.',
					);

					throw new BadRequestException({
						code,
						message,
					});
				}
			}
		}

		throw new BadRequestException({
			code: ERROR_CODES.LLM_PROVIDER_ERROR,
			message: 'LLM processing failed unexpectedly.',
		});
	}

	private extractErrorCodeAndMessage(error: unknown): {
		code: string;
		message: string;
	} {
		if (error instanceof DomainError) {
			return {
				code: error.code,
				message: error.message,
			};
		}

		if (error instanceof BadRequestException) {
			const response = error.getResponse() as {
				code?: string;
				message?: string | string[];
			};
			const message = Array.isArray(response.message)
				? response.message.join(', ')
				: response.message;

			return {
				code: response.code ?? ERROR_CODES.LLM_INVALID_RESPONSE,
				message: message ?? 'Invalid LLM response.',
			};
		}

		return {
			code: ERROR_CODES.LLM_PROVIDER_ERROR,
			message: 'LLM provider request failed.',
		};
	}
}
