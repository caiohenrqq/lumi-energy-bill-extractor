import type { BillRecord } from '@modules/bills/application/ports/bills-repository.port';

export class BillUploadResponseDto {
	private constructor(
		public readonly id: string,
		public readonly status: string,
		public readonly sha256: string,
		public readonly originalFilename: string,
		public readonly fileSizeBytes: string,
		public readonly mimeType: string | null,
		public readonly storageKey: string | null,
		public readonly createdAt: string,
		public readonly updatedAt: string,
		public readonly duplicated: boolean,
	) {}

	static fromRecord(
		record: BillRecord,
		duplicated: boolean,
	): BillUploadResponseDto {
		return new BillUploadResponseDto(
			record.id,
			record.status,
			record.sha256,
			record.originalFilename,
			record.fileSizeBytes.toString(),
			record.mimeType,
			record.storageKey,
			record.createdAt.toISOString(),
			record.updatedAt.toISOString(),
			duplicated,
		);
	}
}
