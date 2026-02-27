import type { LlmAttemptRecord } from '@modules/bills/application/ports/bills-repository.port';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import { BillsListResponseDto } from '@modules/bills/presentation/dto/bill-list-response.dto';
import { BillUploadResponseDto } from '@modules/bills/presentation/dto/bill-upload-response.dto';
import type { ListBillsQueryDto } from '@modules/bills/presentation/dto/bills-list-query.dto';
import { Controller, Get, Param, Post, Query } from '@nestjs/common';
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
	async list(@Query() query: ListBillsQueryDto): Promise<BillsListResponseDto> {
		const result = await this.billsQueryService.listBills(query);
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
