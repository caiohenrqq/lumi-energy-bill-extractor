import { ApiProperty } from '@nestjs/swagger';

export class BillForceRetryRequestDto {
	@ApiProperty({
		description: 'Safety confirmation. Must be true to execute retry.',
		example: true,
	})
	confirm!: boolean;
}
