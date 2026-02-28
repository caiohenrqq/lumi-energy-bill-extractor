import { AppConfigModule } from '@core/config/app/app-config.module';
import { BILLS_REPOSITORY } from '@modules/bills/application/ports/bills-repository.port';
import { BILLS_STORAGE } from '@modules/bills/application/ports/bills-storage.port';
import { BillsDashboardsService } from '@modules/bills/application/services/dashboards/bills-dashboards.service';
import { BillsProcessingService } from '@modules/bills/application/services/processing/bills-processing.service';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BillsRetryService } from '@modules/bills/application/services/retry/bills-retry.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import { BillsLlmExtractorModule } from '@modules/bills/infrastructure/llm/bills-llm-extractor.module';
import { PrismaBillsRepository } from '@modules/bills/infrastructure/repositories/bills-prisma.repository';
import { BillsLocalDiskStorageAdapter } from '@modules/bills/infrastructure/storage/local/bills-local-disk-storage.adapter';
import { BillsController } from '@modules/bills/presentation/bills.controller';
import { DashboardsController } from '@modules/bills/presentation/dashboards.controller';
import { Module } from '@nestjs/common';

@Module({
	imports: [AppConfigModule, BillsLlmExtractorModule],
	controllers: [BillsController, DashboardsController],
	providers: [
		BillsUploadService,
		BillsProcessingService,
		BillsRetryService,
		BillsQueryService,
		BillsDashboardsService,
		PrismaBillsRepository,
		{
			provide: BILLS_REPOSITORY,
			useExisting: PrismaBillsRepository,
		},
		BillsLocalDiskStorageAdapter,
		{
			provide: BILLS_STORAGE,
			useExisting: BillsLocalDiskStorageAdapter,
		},
	],
})
export class BillsModule {}
