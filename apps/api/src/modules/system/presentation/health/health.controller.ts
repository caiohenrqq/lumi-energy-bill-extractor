import { LlmHealthService } from '@modules/system/application/services/llm-health.service';
import { Controller, Get } from '@nestjs/common';
import {
	ApiOkResponse,
	ApiOperation,
	ApiServiceUnavailableResponse,
	ApiTags,
} from '@nestjs/swagger';

@ApiTags('System')
@Controller('health')
export class HealthController {
	constructor(private readonly llmHealthService: LlmHealthService) {}

	@Get()
	@ApiOperation({
		summary: 'Service health status',
	})
	@ApiOkResponse({
		description: 'API is healthy.',
		schema: {
			type: 'object',
			properties: {
				status: { type: 'string', example: 'ok' },
			},
		},
	})
	getStatus() {
		return { status: 'ok' };
	}

	@Get('llm')
	@ApiOperation({
		summary: 'LLM provider health status',
	})
	@ApiOkResponse({
		description: 'LLM provider check succeeded.',
	})
	@ApiServiceUnavailableResponse({
		description: 'LLM provider check failed.',
	})
	async getLlmStatus() {
		return this.llmHealthService.check();
	}
}
