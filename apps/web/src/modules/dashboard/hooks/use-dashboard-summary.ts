import { apiService } from '@core/api/api-service';
import { useCallback, useEffect, useState } from 'react';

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

export const useDashboardSummary = () => {
	const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [hasData, setHasData] = useState(false);

	const fetchSummary = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [energy, finance] = await Promise.all([
				apiService.getEnergyDashboard({ limit: 100 }),
				apiService.getFinanceDashboard({ limit: 100 }),
			]);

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
			setError(caughtError instanceof Error ? caughtError.message : '');
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchSummary();
	}, [fetchSummary]);

	return { summary, loading, error, hasData, refresh: fetchSummary };
};
