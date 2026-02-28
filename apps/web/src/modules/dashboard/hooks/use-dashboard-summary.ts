import { apiService } from '@core/api/api-service';
import { isTimeoutError, retryOnTimeout } from '@core/api/timeout-retry';
import { useI18n } from '@core/i18n/hook';
import { useCallback, useEffect, useState } from 'react';
import type { BillsFilters } from '@modules/bills/types/bills-filters';
import { buildBillsQueryFilters } from '@modules/bills/utils/build-bills-query-filters';

export type DashboardSummary = {
	totalEnergyConsumption: number;
	totalCompensatedEnergy: number;
	totalBilledAmount: number;
	totalSavings: number;
};

const emptySummary: DashboardSummary = {
	totalEnergyConsumption: 0,
	totalCompensatedEnergy: 0,
	totalBilledAmount: 0,
	totalSavings: 0,
};

export const useDashboardSummary = (filters: BillsFilters) => {
	const { t } = useI18n();
	const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
	const [loading, setLoading] = useState(true);
	const [warmingUp, setWarmingUp] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [hasData, setHasData] = useState(false);

	const fetchSummary = useCallback(async () => {
		const queryFilters = buildBillsQueryFilters(filters);
		setLoading(true);
		setWarmingUp(false);
		setError(null);
		try {
			const [energy, finance] = await retryOnTimeout(
				() =>
					Promise.all([
						apiService.getEnergyDashboard({ ...queryFilters, limit: 100 }),
						apiService.getFinanceDashboard({ ...queryFilters, limit: 100 }),
					]),
				{
					retries: 2,
					delayMs: 12000,
					onRetry: () => setWarmingUp(true),
				},
			);

			setSummary({
				totalEnergyConsumption: energy.items.reduce(
					(total, item) => total + item.energyConsumptionKwh,
					0,
				),
				totalCompensatedEnergy: energy.items.reduce(
					(total, item) => total + item.compensatedEnergyKwh,
					0,
				),
				totalBilledAmount: finance.items.reduce(
					(total, item) => total + item.totalAmountWithoutGdBrl,
					0,
				),
				totalSavings: finance.items.reduce(
					(total, item) => total + item.gdSavingsBrl,
					0,
				),
			});

			setHasData(energy.items.length > 0 || finance.items.length > 0);
		} catch (caughtError) {
			if (isTimeoutError(caughtError)) {
				setError(t.errors.apiWakingUp);
			} else {
				setError(caughtError instanceof Error ? caughtError.message : '');
			}
		} finally {
			setLoading(false);
			setWarmingUp(false);
		}
	}, [filters, t.errors.apiWakingUp]);

	useEffect(() => {
		void fetchSummary();
	}, [fetchSummary]);

	return { summary, loading, warmingUp, error, hasData, refresh: fetchSummary };
};
