import { AppConfigModule } from '@core/config/app/app-config.module';
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
	imports: [AppConfigModule],
	providers: [PrismaService],
	exports: [PrismaService],
})
export class PrismaModule {}
