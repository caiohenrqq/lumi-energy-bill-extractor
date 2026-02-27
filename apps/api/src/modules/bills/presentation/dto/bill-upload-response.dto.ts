import type { BillRecord } from '@modules/bills/application/ports/bills-repository.port';
import { ApiProperty } from '@nestjs/swagger';

type BillUploadResponseDtoProps = {
	id: string;
	status: string;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: string;
	mimeType: string | null;
	storageKey: string | null;
	createdAt: string;
	updatedAt: string;
	duplicated: boolean;
};

export class BillUploadResponseDto {
	@ApiProperty()
	public readonly id: string;
	@ApiProperty()
	public readonly status: string;
	@ApiProperty()
	public readonly sha256: string;
	@ApiProperty()
	public readonly originalFilename: string;
	@ApiProperty({
		description: 'Serialized bigint value in bytes.',
	})
	public readonly fileSizeBytes: string;
	@ApiProperty({ nullable: true })
	public readonly mimeType: string | null;
	@ApiProperty({ nullable: true })
	public readonly storageKey: string | null;
	@ApiProperty({ format: 'date-time' })
	public readonly createdAt: string;
	@ApiProperty({ format: 'date-time' })
	public readonly updatedAt: string;
	@ApiProperty()
	public readonly duplicated: boolean;

	private constructor(props: BillUploadResponseDtoProps) {
		Object.assign(this, props);
	}

	static fromRecord(
		record: BillRecord,
		duplicated: boolean,
	): BillUploadResponseDto {
		return new BillUploadResponseDto({
			id: record.id,
			status: record.status,
			sha256: record.sha256,
			originalFilename: record.originalFilename,
			fileSizeBytes: record.fileSizeBytes.toString(),
			mimeType: record.mimeType,
			storageKey: record.storageKey,
			createdAt: record.createdAt.toISOString(),
			updatedAt: record.updatedAt.toISOString(),
			duplicated,
		});
	}
}
