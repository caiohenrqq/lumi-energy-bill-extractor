import { ApiProperty } from '@nestjs/swagger';

type CursorPageInfoDtoProps = {
	nextCursor: string | null;
	limit: number;
};

export class CursorPageInfoDto {
	@ApiProperty({ nullable: true })
	public readonly nextCursor: string | null;
	@ApiProperty()
	public readonly limit: number;

	constructor(props: CursorPageInfoDtoProps) {
		Object.assign(this, props);
	}
}
