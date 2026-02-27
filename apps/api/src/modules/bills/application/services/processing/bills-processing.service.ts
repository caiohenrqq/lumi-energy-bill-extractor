import { AppConfigService } from '@core/config/app/app-config.service';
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
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { LLM_ATTEMPT_STATUS } from '@shared/constants/llm-attempt-status';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class BillsProcessingService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_LLM_EXTRACTOR)
		private readonly billsLlmExtractor: BillsLlmExtractorPort,
		private readonly appConfig: AppConfigService,
		private readonly logger: PinoLogger,
	) {}

	async processPendingBill(
		bill: BillRecord,
		pdfBuffer: Buffer,
	): Promise<BillRecord> {
		const maxAttempts = this.appConfig.retryLlmIfError
			? this.appConfig.retryLlmMaxChances
			: 1;
		const extractorIdentity = this.billsLlmExtractor.describe();

		for (let attempt = 1; attempt <= maxAttempts; attempt++) {
			const attemptStartedAt = Date.now();
			let attemptProvider = extractorIdentity.provider;
			let attemptModel = extractorIdentity.model;
			let tokensInput: number | null = null;
			let tokensOutput: number | null = null;
			let rawResponseJson: unknown | null = null;

			try {
				const extraction = await this.billsLlmExtractor.extractFromPdf({
					pdf: pdfBuffer,
					filename: bill.originalFilename,
					mimeType: bill.mimeType ?? 'application/pdf',
				});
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
					requestId: null,
					durationMs,
					tokensInput,
					tokensOutput,
					status: LLM_ATTEMPT_STATUS.SUCCESS,
					errorCode: null,
					errorMessage: null,
					rawResponseJson,
				});

				return await this.billsRepository.markProcessingSuccess({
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
			} catch (error) {
				const { code, message } = this.extractErrorCodeAndMessage(error);
				const durationMs = Date.now() - attemptStartedAt;

				await this.billsRepository.createLlmAttempt({
					billId: bill.id,
					attemptNumber: attempt,
					provider: attemptProvider,
					model: attemptModel,
					requestId: null,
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
						billId: bill.id,
						attemptNumber: attempt,
						maxAttempts,
						errorCode: code,
					},
					'LLM attempt failed.',
				);

				if (attempt === maxAttempts) {
					await this.billsRepository.markProcessingFailure({
						billId: bill.id,
						errorCode: code,
						errorMessage: message,
					});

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
		if (error instanceof BadRequestException) {
			const response = error.getResponse() as {
				code?: string;
				message?: string;
			};

			return {
				code: response.code ?? ERROR_CODES.LLM_INVALID_RESPONSE,
				message: response.message ?? 'Invalid LLM response.',
			};
		}

		return {
			code: ERROR_CODES.LLM_PROVIDER_ERROR,
			message: 'LLM provider request failed.',
		};
	}
}
