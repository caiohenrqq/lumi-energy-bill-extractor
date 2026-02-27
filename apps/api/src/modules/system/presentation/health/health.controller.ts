import { LlmHealthService } from '@modules/system/application/services/llm-health.service';
import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
	constructor(private readonly llmHealthService: LlmHealthService) {}

	@Get()
	getStatus() {
		return { status: 'ok' };
	}

	@Get('llm')
	async getLlmStatus() {
		return this.llmHealthService.check();
	}
}
