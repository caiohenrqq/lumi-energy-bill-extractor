import { useI18n } from '@core/i18n/hook';
import { BillListItem } from '@core/types/api-contract';
import { PrimaryButton } from '@shared/components/primary-button';
import { SkeletonBlock } from '@shared/components/skeleton-block';
import { StateMessage } from '@shared/components/state-message';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Eye, RefreshCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBills } from '../hooks/use-bills';
import { type BillsFilters, defaultBillsFilters } from '../types/bills-filters';
import { BillDetailsPanel } from './bill-details-panel';
import { BillStatusBadge } from './bill-status-badge';
import {
	BillsFilters as BillsFiltersPanel,
	FiltersToggleButton,
} from './bills-filters';

type BillsSectionProps = {
	highlightedBillId: string | null;
	onClearHighlightedBill: () => void;
};

export const BillsSection = ({
	highlightedBillId,
	onClearHighlightedBill,
}: BillsSectionProps) => {
	const { t, formatDate } = useI18n();
	const [draftFilters, setDraftFilters] =
		useState<BillsFilters>(defaultBillsFilters);
	const [appliedFilters, setAppliedFilters] =
		useState<BillsFilters>(defaultBillsFilters);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const {
		items,
		loading,
		warmingUp,
		error,
		hasMore,
		loadingMore,
		loadMore,
		refresh,
	} = useBills(appliedFilters);
	const [selectedBillId, setSelectedBillId] = useState<string | null>(null);

	const applyFilters = () => {
		setAppliedFilters(draftFilters);
		setSelectedBillId(null);
	};

	const clearFilters = () => {
		setDraftFilters(defaultBillsFilters);
		setAppliedFilters(defaultBillsFilters);
		setSelectedBillId(null);
	};

	useEffect(() => {
		if (!highlightedBillId) return;
		const timeout = window.setTimeout(() => onClearHighlightedBill(), 3000);
		return () => window.clearTimeout(timeout);
	}, [highlightedBillId, onClearHighlightedBill]);

	const selectedBill = useMemo<BillListItem | null>(() => {
		return items.find((item) => item.id === selectedBillId) ?? null;
	}, [items, selectedBillId]);

	const rowVariants = {
		hidden: { opacity: 0, y: 6 },
		visible: (index: number) => ({
			opacity: 1,
			y: 0,
			transition: { delay: Math.min(index * 0.03, 0.24) },
		}),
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
						{t.bills.title}
					</h2>
					<p className="text-sm text-[var(--text-muted)]">{t.bills.subtitle}</p>
				</div>
				<div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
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
				</div>
			</div>
			<AnimatePresence initial={false}>
				{filtersOpen ? (
					<motion.div
						key="bills-filters"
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
							<BillsFiltersPanel
								filters={draftFilters}
								onChange={setDraftFilters}
								onApply={applyFilters}
								onClear={clearFilters}
								loading={loading || loadingMore}
							/>
						</motion.div>
					</motion.div>
				) : null}
			</AnimatePresence>

			{loading ? (
				<div className="surface-panel min-w-0 overflow-hidden rounded-2xl">
					<div className="space-y-3 p-4 md:hidden">
						{Array.from({ length: 4 }).map((_, index) => (
							<div
								key={`bills-card-skeleton-${index + 1}`}
								className="rounded-xl border border-[var(--surface-border)] bg-white/80 p-3"
							>
								<SkeletonBlock className="h-4 w-44" />
								<SkeletonBlock className="mt-3 h-3 w-28" />
								<SkeletonBlock className="mt-3 h-6 w-20 rounded-full" />
								<SkeletonBlock className="mt-3 h-3 w-24" />
							</div>
						))}
					</div>
					<div className="hidden overflow-x-auto md:block">
						<table className="min-w-full">
							<thead>
								<tr className="bg-[var(--brand-soft)]/70">
									{Array.from({ length: 5 }).map((_, index) => (
										<th
											key={`bills-head-skeleton-${index + 1}`}
											className="px-4 py-3"
										>
											<SkeletonBlock className="h-3 w-20" />
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{Array.from({ length: 6 }).map((_, rowIndex) => (
									<tr
										key={`bills-row-skeleton-${rowIndex + 1}`}
										className="border-t border-[var(--surface-border)]/60"
									>
										<td className="px-4 py-3">
											<SkeletonBlock className="h-4 w-52" />
										</td>
										<td className="px-4 py-3">
											<SkeletonBlock className="h-4 w-28" />
										</td>
										<td className="px-4 py-3">
											<SkeletonBlock className="h-6 w-20 rounded-full" />
										</td>
										<td className="px-4 py-3">
											<SkeletonBlock className="h-4 w-24" />
										</td>
										<td className="px-4 py-3">
											<SkeletonBlock className="h-4 w-12" />
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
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
			{!loading && !error && items.length === 0 ? (
				<StateMessage
					title={t.states.empty}
					description={t.bills.emptyDescription}
				/>
			) : null}

			{!loading && !error && items.length > 0 ? (
				<div className="flex flex-col gap-5 lg:flex-row">
					<motion.div
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						className="surface-panel min-w-0 flex-1 overflow-hidden rounded-2xl"
					>
						<div className="md:hidden">
							<div className="space-y-3 p-4">
								{items.map((bill, index) => (
									<motion.article
										key={bill.id}
										custom={index}
										variants={rowVariants}
										initial="hidden"
										animate="visible"
										className={`rounded-xl border p-3 ${
											bill.id === highlightedBillId
												? 'border-[var(--brand)] bg-[var(--brand-soft)]/70'
												: 'border-[var(--surface-border)] bg-white/80'
										}`}
									>
										<p className="truncate text-sm font-semibold text-[var(--text-main)]">
											{bill.originalFilename}
										</p>
										<div className="mt-2 flex items-center justify-between gap-3">
											<p className="text-xs text-[var(--text-muted)]">
												{bill.referenceMonth ?? t.states.notAvailable}
											</p>
											<BillStatusBadge status={bill.status} />
										</div>
										<div className="mt-3 flex items-center justify-between">
											<p className="text-xs text-[var(--text-muted)]">
												{formatDate(bill.createdAt)}
											</p>
											<button
												type="button"
												onClick={() => setSelectedBillId(bill.id)}
												aria-label={t.actions.view}
												title={t.actions.view}
												className="rounded-xl border border-[var(--surface-border)] bg-white p-2 text-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
											>
												<Eye size={16} aria-hidden="true" />
											</button>
										</div>
									</motion.article>
								))}
							</div>
						</div>

						<div className="hidden overflow-x-auto md:block">
							<table className="min-w-full divide-y divide-[var(--surface-border)]">
								<thead>
									<tr className="bg-[var(--brand-soft)]/80 text-left text-xs uppercase tracking-wide text-[var(--text-muted)]">
										<th className="px-4 py-3">{t.labels.filename}</th>
										<th className="px-4 py-3">{t.labels.referenceMonth}</th>
										<th className="px-4 py-3">{t.labels.status}</th>
										<th className="px-4 py-3">{t.labels.createdAt}</th>
										<th className="px-4 py-3">{t.labels.actions}</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-[var(--surface-border)]/70">
									{items.map((bill, index) => (
										<motion.tr
											key={bill.id}
											custom={index}
											variants={rowVariants}
											initial="hidden"
											animate="visible"
											className={`transition-colors hover:bg-white ${
												bill.id === highlightedBillId
													? 'bg-[var(--brand-soft)]'
													: 'bg-white/70'
											}`}
										>
											<td className="px-4 py-3 text-sm font-medium text-[var(--text-main)]">
												{bill.originalFilename}
											</td>
											<td className="px-4 py-3 text-sm text-[var(--text-muted)]">
												{bill.referenceMonth ?? t.states.notAvailable}
											</td>
											<td className="px-4 py-3">
												<BillStatusBadge status={bill.status} />
											</td>
											<td className="px-4 py-3 text-sm text-[var(--text-muted)]">
												{formatDate(bill.createdAt)}
											</td>
											<td className="px-4 py-3">
												<button
													type="button"
													onClick={() => setSelectedBillId(bill.id)}
													aria-label={t.actions.view}
													title={t.actions.view}
													className="rounded-xl p-2 text-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
												>
													<Eye size={16} aria-hidden="true" />
												</button>
											</td>
										</motion.tr>
									))}
								</tbody>
							</table>
						</div>

						{hasMore ? (
							<div className="border-t border-[var(--surface-border)] p-4">
								<PrimaryButton
									label={loadingMore ? t.states.loading : t.actions.loadMore}
									icon={<ChevronDown size={15} />}
									disabled={loadingMore}
									onClick={() => void loadMore()}
								/>
							</div>
						) : null}
					</motion.div>

					<AnimatePresence>
						{selectedBill ? (
							<BillDetailsPanel
								bill={selectedBill}
								onClose={() => setSelectedBillId(null)}
							/>
						) : null}
					</AnimatePresence>
				</div>
			) : null}
		</motion.section>
	);
};
