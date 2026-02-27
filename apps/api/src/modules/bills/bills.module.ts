import { AppConfigModule } from '@core/config/app/app-config.module';
import { BILLS_REPOSITORY } from '@modules/bills/application/ports/bills-repository.port';
import { BILLS_STORAGE } from '@modules/bills/application/ports/bills-storage.port';
import { BillsService } from '@modules/bills/application/services/bills.service';
import { BillsLlmExtractorModule } from '@modules/bills/infrastructure/llm/bills-llm-extractor.module';
import { PrismaBillsRepository } from '@modules/bills/infrastructure/repositories/bills-prisma.repository';
import { BillsLocalDiskStorageAdapter } from '@modules/bills/infrastructure/storage/local/bills-local-disk-storage.adapter';
import { BillsController } from '@modules/bills/presentation/bills.controller';
import { Module } from '@nestjs/common';

@Module({
	imports: [AppConfigModule, BillsLlmExtractorModule],
	controllers: [BillsController],
	providers: [
		BillsService,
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
