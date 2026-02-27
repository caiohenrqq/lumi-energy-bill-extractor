import type { LlmAttemptRecord } from '@modules/bills/application/ports/bills-repository.port';
import { BillsService } from '@modules/bills/application/services/bills.service';
import { BillUploadResponseDto } from '@modules/bills/presentation/dto/bill-upload-response.dto';
import { Controller, Get, Param, Post } from '@nestjs/common';
import {
	FileUpload,
	type UploadedFile,
} from '@shared/decorators/file-upload.decorator';

@Controller('bills')
export class BillsController {
	constructor(private readonly billsService: BillsService) {}

	@Post()
	async upload(
		@FileUpload() file: UploadedFile,
	): Promise<BillUploadResponseDto> {
		const result = await this.billsService.uploadBill({
			filename: file.filename,
			mimetype: file.mimetype,
			buffer: file.buffer,
		});

		return BillUploadResponseDto.fromRecord(result.bill, result.duplicated);
	}

	@Get(':id/attempts')
	async listAttempts(@Param('id') id: string) {
		const attempts = await this.billsService.listLlmAttemptsByBillId(id);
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
