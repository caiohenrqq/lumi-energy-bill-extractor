import { useI18n } from '@core/i18n/hook';
import { BillsFilters } from '@modules/bills/components/bills-filters';
import {
	defaultBillsFilters,
	type BillsFilters as BillsFiltersModel,
} from '@modules/bills/types/bills-filters';
import { PrimaryButton } from '@shared/components/primary-button';
import { SkeletonBlock } from '@shared/components/skeleton-block';
import { SimpleCard } from '@shared/components/simple-card';
import { StateMessage } from '@shared/components/state-message';
import { useState } from 'react';
import { useDashboardSummary } from '../hooks/use-dashboard-summary';

type DashboardSectionProps = {
	onGoToBills: () => void;
};

export const DashboardSection = ({ onGoToBills }: DashboardSectionProps) => {
	const { t, formatCurrency, formatKwh } = useI18n();
	const [draftFilters, setDraftFilters] = useState<BillsFiltersModel>(
		defaultBillsFilters,
	);
	const [appliedFilters, setAppliedFilters] = useState<BillsFiltersModel>(
		defaultBillsFilters,
	);
	const { summary, loading, warmingUp, error, hasData, refresh } =
		useDashboardSummary(appliedFilters);

	const applyFilters = () => {
		setAppliedFilters(draftFilters);
	};

	const clearFilters = () => {
		setDraftFilters(defaultBillsFilters);
		setAppliedFilters(defaultBillsFilters);
	};

	return (
		<section className="space-y-7">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="space-y-1">
					<h2 className="text-2xl font-semibold text-[var(--text-main)]">
						{t.dashboard.title}
					</h2>
					<p className="text-sm text-[var(--text-muted)]">{t.dashboard.subtitle}</p>
				</div>
				<div className="flex gap-2.5">
					<PrimaryButton label={t.actions.refresh} onClick={() => void refresh()} />
					<PrimaryButton label={t.actions.goToBills} onClick={onGoToBills} />
				</div>
			</div>

			<BillsFilters
				filters={draftFilters}
				onChange={setDraftFilters}
				onApply={applyFilters}
				onClear={clearFilters}
				loading={loading}
			/>

			{loading ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{Array.from({ length: 4 }).map((_, index) => (
						<div
							key={`dashboard-skeleton-${index + 1}`}
							className="surface-panel rounded-2xl p-6"
						>
							<SkeletonBlock className="h-4 w-24" />
							<SkeletonBlock className="mt-4 h-8 w-36" />
							<SkeletonBlock className="mt-3 h-3 w-20" />
						</div>
					))}
				</div>
			) : null}
			{loading && warmingUp ? (
				<StateMessage
					title={t.states.loading}
					description={t.errors.apiWakingUp}
				/>
			) : null}
			{error ? (
				<StateMessage tone="error" title={t.states.error} description={error} />
			) : null}
			{!loading && !error && !hasData ? (
				<StateMessage
					title={t.states.empty}
					description={t.dashboard.emptyDescription}
				/>
			) : null}

			{!loading && !error && hasData ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<SimpleCard
						title={t.dashboard.cards.totalEnergy}
						value={formatKwh(summary.totalEnergyConsumption)}
					/>
					<SimpleCard
						title={t.dashboard.cards.totalCompensated}
						value={formatKwh(summary.totalCompensatedEnergy)}
					/>
					<SimpleCard
						title={t.dashboard.cards.totalBilled}
						value={formatCurrency(summary.totalBilledAmount)}
					/>
					<SimpleCard
						title={t.dashboard.cards.totalSavings}
						value={formatCurrency(summary.totalSavings)}
					/>
				</div>
			) : null}
		</section>
	);
};
