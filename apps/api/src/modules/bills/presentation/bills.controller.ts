import type { LlmAttemptRecord } from '@modules/bills/application/ports/bills-repository.port';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import { BillsListResponseDto } from '@modules/bills/presentation/dto/bill-list-response.dto';
import { BillUploadResponseDto } from '@modules/bills/presentation/dto/bill-upload-response.dto';
import type { ListBillsQueryDto } from '@modules/bills/presentation/dto/bills-list-query.dto';
import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
	FileUpload,
	type UploadedFile,
} from '@shared/decorators/file-upload.decorator';

@Controller('bills')
export class BillsController {
	constructor(
		private readonly billsUploadService: BillsUploadService,
		private readonly billsQueryService: BillsQueryService,
	) {}

	@Post()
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
	async list(@Query() query: ListBillsQueryDto): Promise<BillsListResponseDto> {
		const result = await this.billsQueryService.listBills(query);
		return BillsListResponseDto.fromResult(result);
	}

	@Get(':id/attempts')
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
