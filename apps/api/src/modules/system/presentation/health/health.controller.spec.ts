import { HealthController } from './health.controller';

describe('HealthController', () => {
	it('returns API health status', () => {
		const controller = new HealthController();
		expect(controller.getStatus()).toEqual({ status: 'ok' });
	});
});
