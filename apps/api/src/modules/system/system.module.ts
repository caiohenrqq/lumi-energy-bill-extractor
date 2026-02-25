import { HealthController } from '@modules/system/presentation/health/health.controller';
import { Module } from '@nestjs/common';

@Module({
	controllers: [HealthController],
})
export class SystemModule {}
