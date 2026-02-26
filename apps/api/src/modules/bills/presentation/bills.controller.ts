import { BillsService } from '@modules/bills/application/services/bills.service';
import { BillUploadResponseDto } from '@modules/bills/presentation/dto/bill-upload-response.dto';
import { Controller, Post } from '@nestjs/common';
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
}
