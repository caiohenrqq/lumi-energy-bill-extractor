import type { LlmAttemptRecord } from '@modules/bills/application/ports/bills-repository.port';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BillsRetryService } from '@modules/bills/application/services/retry/bills-retry.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import { BillForceRetryRequestDto } from '@modules/bills/presentation/dto/bill-force-retry-request.dto';
import { BillsListResponseDto } from '@modules/bills/presentation/dto/bill-list-response.dto';
import { BillUploadResponseDto } from '@modules/bills/presentation/dto/bill-upload-response.dto';
import type { ListBillsQueryDto } from '@modules/bills/presentation/dto/bills-list-query.dto';
import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Param,
	ParseUUIDPipe,
	Post,
	Query,
} from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConsumes,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import { ERROR_CODES } from '@shared/constants/error-codes';
import {
	FileUpload,
	type UploadedFile,
} from '@shared/decorators/file-upload.decorator';

@ApiTags('Bills')
@Controller('bills')
export class BillsController {
	constructor(
		private readonly billsUploadService: BillsUploadService,
		private readonly billsQueryService: BillsQueryService,
		private readonly billsRetryService: BillsRetryService,
	) {}

	@Post()
	@ApiOperation({
		summary: 'Upload and process an energy bill PDF',
	})
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		schema: {
			type: 'object',
			required: ['file'],
			properties: {
				file: {
					type: 'string',
					format: 'binary',
				},
			},
		},
	})
	@ApiCreatedResponse({
		description: 'Bill accepted and processing result returned.',
		type: BillUploadResponseDto,
	})
	@ApiBadRequestResponse({
		description: 'Invalid upload input.',
	})
	async upload(
		@FileUpload() file: UploadedFile,
	): Promise<BillUploadResponseDto> {
		const result = await this.billsUploadService.uploadBill({
			filename: file.filename,
			mimetype: file.mimetype,
			buffer: file.buffer,
		});

		return BillUploadResponseDto.fromRecord(result.bill, result.duplicated);
	}

	@Post(':id/retry')
	@ApiOperation({
		summary: 'Force retry processing of an existing bill',
		description:
			'Retries a bill by id for SUCCESS/FAILURE statuses and appends new LLM attempt numbers.',
	})
	@ApiParam({ name: 'id', type: String, format: 'uuid' })
	@ApiBody({
		type: BillForceRetryRequestDto,
	})
	@ApiCreatedResponse({
		description: 'Bill retried and processing result returned.',
		type: BillUploadResponseDto,
	})
	@ApiBadRequestResponse({
		description: 'Invalid id, pending status, or missing confirm=true.',
	})
	async forceRetry(
		@Param('id', new ParseUUIDPipe()) id: string,
		@Body() body: BillForceRetryRequestDto,
	): Promise<BillUploadResponseDto> {
		if (body?.confirm !== true) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'confirm must be true.',
			});
		}

		const bill = await this.billsRetryService.forceRetryById(id);
		return BillUploadResponseDto.fromRecord(bill, false);
	}

	@Get()
	@ApiOperation({
		summary: 'List bills with filters and cursor pagination',
	})
	@ApiQuery({ name: 'customerNumber', required: false, type: String })
	@ApiQuery({ name: 'from', required: false, type: String })
	@ApiQuery({ name: 'to', required: false, type: String })
	@ApiQuery({ name: 'referenceMonth', required: false, type: String })
	@ApiQuery({ name: 'limit', required: false, type: String })
	@ApiQuery({ name: 'cursor', required: false, type: String })
	@ApiOkResponse({
		description: 'Bills page result.',
		type: BillsListResponseDto,
	})
	@ApiBadRequestResponse({
		description:
			'No bills available yet when requesting default list without filters. Upload a PDF first via POST /api/bills.',
	})
	async list(@Query() query: ListBillsQueryDto): Promise<BillsListResponseDto> {
		const result = await this.billsQueryService.listBills(query);

		const hasQueryParams = Object.values(query).some((value) => {
			if (value === undefined || value === null) return false;
			if (typeof value === 'string') return value.trim().length > 0;
			return true;
		});

		if (!hasQueryParams && result.items.length === 0) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message:
					'No bills found. Upload a PDF using POST /api/bills with multipart field "file".',
			});
		}

		return BillsListResponseDto.fromResult(result);
	}

	@Get(':id/attempts')
	@ApiOperation({
		summary: 'List LLM attempts for a bill',
	})
	@ApiParam({ name: 'id', type: String })
	@ApiOkResponse({
		description: 'LLM attempts ordered by attempt number.',
		schema: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					id: { type: 'string' },
					billId: { type: 'string' },
					attemptNumber: { type: 'number' },
					provider: { type: 'string' },
					model: { type: 'string' },
					requestId: { type: 'string', nullable: true },
					durationMs: { type: 'number', nullable: true },
					tokensInput: { type: 'number', nullable: true },
					tokensOutput: { type: 'number', nullable: true },
					status: { type: 'string' },
					errorCode: { type: 'string', nullable: true },
					errorMessage: { type: 'string', nullable: true },
					rawResponseJson: { nullable: true },
					createdAt: { type: 'string', format: 'date-time' },
				},
			},
		},
	})
	@ApiBadRequestResponse({
		description: 'Bill not found or invalid id.',
	})
	async listAttempts(@Param('id') id: string) {
		const attempts = await this.billsQueryService.listLlmAttemptsByBillId(id);
		return attempts.map((attempt) => this.toAttemptDto(attempt));
	}

	private toAttemptDto(attempt: LlmAttemptRecord) {
		return {
			id: attempt.id,
			billId: attempt.billId,
			attemptNumber: attempt.attemptNumber,
			provider: attempt.provider,
			model: attempt.model,
			requestId: attempt.requestId,
			durationMs: attempt.durationMs,
			tokensInput: attempt.tokensInput,
			tokensOutput: attempt.tokensOutput,
			status: attempt.status,
			errorCode: attempt.errorCode,
			errorMessage: attempt.errorMessage,
			rawResponseJson: attempt.rawResponseJson,
			createdAt: attempt.createdAt.toISOString(),
		};
	}
}
