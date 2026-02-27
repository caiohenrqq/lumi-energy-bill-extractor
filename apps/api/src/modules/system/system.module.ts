import { AppConfigModule } from '@core/config/app/app-config.module';
import { LlmHealthService } from '@modules/system/application/services/llm-health.service';
import { HealthController } from '@modules/system/presentation/health/health.controller';
import { Module } from '@nestjs/common';

@Module({
	imports: [AppConfigModule],
	controllers: [HealthController],
	providers: [LlmHealthService],
})
export class SystemModule {}
