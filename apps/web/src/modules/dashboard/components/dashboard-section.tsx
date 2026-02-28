import { useI18n } from '@core/i18n/hook';
import {
	BillsFilters,
	FiltersToggleButton,
} from '@modules/bills/components/bills-filters';
import {
	type BillsFilters as BillsFiltersModel,
	defaultBillsFilters,
} from '@modules/bills/types/bills-filters';
import { PrimaryButton } from '@shared/components/primary-button';
import { SimpleCard } from '@shared/components/simple-card';
import { SkeletonBlock } from '@shared/components/skeleton-block';
import { StateMessage } from '@shared/components/state-message';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, RefreshCcw } from 'lucide-react';
import { useState } from 'react';
import { useDashboardSummary } from '../hooks/use-dashboard-summary';

type DashboardSectionProps = {
	onGoToBills: () => void;
};

export const DashboardSection = ({ onGoToBills }: DashboardSectionProps) => {
	const { t, formatCurrency, formatKwh } = useI18n();
	const [draftFilters, setDraftFilters] =
		useState<BillsFiltersModel>(defaultBillsFilters);
	const [appliedFilters, setAppliedFilters] =
		useState<BillsFiltersModel>(defaultBillsFilters);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const { summary, loading, warmingUp, error, hasData, refresh } =
		useDashboardSummary(appliedFilters);

	const applyFilters = () => {
		setAppliedFilters(draftFilters);
	};

	const clearFilters = () => {
		setDraftFilters(defaultBillsFilters);
		setAppliedFilters(defaultBillsFilters);
	};

	const cardsContainer = {
		hidden: { opacity: 0 },
		visible: {
			opacity: 1,
			transition: { staggerChildren: 0.07, delayChildren: 0.05 },
		},
	};

	return (
		<motion.section
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className="space-y-7"
		>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="space-y-1">
					<h2 className="text-2xl font-semibold text-[var(--text-main)]">
						{t.dashboard.title}
					</h2>
					<p className="text-sm text-[var(--text-muted)]">
						{t.dashboard.subtitle}
					</p>
				</div>
				<div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
					<FiltersToggleButton
						open={filtersOpen}
						onToggle={() => setFiltersOpen((previous) => !previous)}
					/>
					<PrimaryButton
						label={t.actions.refresh}
						icon={<RefreshCcw size={15} />}
						className="w-full sm:w-auto"
						onClick={() => void refresh()}
					/>
					<PrimaryButton
						label={t.actions.goToBills}
						icon={<ArrowRight size={15} />}
						className="w-full sm:w-auto"
						onClick={onGoToBills}
					/>
				</div>
			</div>

			<AnimatePresence initial={false}>
				{filtersOpen ? (
					<motion.div
						key="dashboard-filters"
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
						className="overflow-hidden"
					>
						<motion.div
							initial={{ y: -10 }}
							animate={{ y: 0 }}
							exit={{ y: -6 }}
							transition={{ duration: 0.2 }}
						>
							<BillsFilters
								filters={draftFilters}
								onChange={setDraftFilters}
								onApply={applyFilters}
								onClear={clearFilters}
								loading={loading}
							/>
						</motion.div>
					</motion.div>
				) : null}
			</AnimatePresence>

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
				<motion.div
					variants={cardsContainer}
					initial="hidden"
					animate="visible"
					className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
				>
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
				</motion.div>
			) : null}
		</motion.section>
	);
};
