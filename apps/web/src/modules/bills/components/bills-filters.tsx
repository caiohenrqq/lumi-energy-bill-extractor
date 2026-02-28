import { useI18n } from '@core/i18n/hook';
import { PrimaryButton } from '@shared/components/primary-button';
import {
	CalendarRange,
	CalendarSearch,
	Check,
	RotateCcw,
	SlidersHorizontal,
	UserRound,
} from 'lucide-react';
import type { BillsFilters as BillsFiltersModel } from '../types/bills-filters';

type BillsFiltersProps = {
	filters: BillsFiltersModel;
	onChange: (next: BillsFiltersModel) => void;
	onApply: () => void;
	onClear: () => void;
	loading?: boolean;
};

type FiltersToggleButtonProps = {
	open: boolean;
	onToggle: () => void;
};

const countAppliedFilters = (filters: BillsFiltersModel): number => {
	let count = 0;
	if (filters.customerNumber.trim()) count += 1;
	if (filters.mode === 'exact' && filters.exactMonth.trim()) count += 1;
	if (filters.mode === 'range' && filters.fromMonth.trim()) count += 1;
	if (filters.mode === 'range' && filters.toMonth.trim()) count += 1;
	return count;
};

export const FiltersToggleButton = ({
	open,
	onToggle,
}: FiltersToggleButtonProps) => {
	const { t } = useI18n();

	return (
		<button
			type="button"
			onClick={onToggle}
			className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:w-auto ${
				open
					? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)]'
					: 'border-[var(--surface-border)] bg-white text-[var(--text-main)] hover:bg-[var(--brand-soft)]/50'
			}`}
		>
			<SlidersHorizontal size={15} aria-hidden="true" />
			{t.actions.filters}
		</button>
	);
};

export const BillsFilters = ({
	filters,
	onChange,
	onApply,
	onClear,
	loading = false,
}: BillsFiltersProps) => {
	const { t } = useI18n();
	const appliedCount = countAppliedFilters(filters);

	return (
		<div className="surface-panel rounded-2xl p-4 sm:p-6">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<p className="text-sm font-semibold text-[var(--text-main)]">
					{t.actions.filters}
				</p>
				{appliedCount > 0 ? (
					<span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-strong)]">
						{appliedCount}
					</span>
				) : null}
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<label className="space-y-1.5 text-sm">
					<span className="flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
						<UserRound size={14} aria-hidden="true" />
						{t.filters.customerNumber}
					</span>
					<input
						type="text"
						value={filters.customerNumber}
						onChange={(event) =>
							onChange({ ...filters, customerNumber: event.target.value })
						}
						placeholder={t.filters.customerNumberPlaceholder}
						className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2.5 text-sm text-[var(--text-main)] shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
					/>
				</label>

				<label className="space-y-1.5 text-sm">
					<span className="flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
						<CalendarRange size={14} aria-hidden="true" />
						{t.filters.mode}
					</span>
					<select
						value={filters.mode}
						onChange={(event) => {
							const mode = event.target.value as BillsFiltersModel['mode'];
							onChange({
								...filters,
								mode,
								exactMonth: mode === 'exact' ? filters.exactMonth : '',
								fromMonth: mode === 'range' ? filters.fromMonth : '',
								toMonth: mode === 'range' ? filters.toMonth : '',
							});
						}}
						className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2.5 text-sm font-medium text-[var(--text-main)] shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
					>
						<option value="range">{t.filters.modeRange}</option>
						<option value="exact">{t.filters.modeExact}</option>
					</select>
				</label>
			</div>

			<div className="mt-4 grid gap-4 md:grid-cols-2">
				{filters.mode === 'exact' ? (
					<label className="space-y-1.5 text-sm">
						<span className="flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
							<CalendarSearch size={14} aria-hidden="true" />
							{t.filters.exactMonth}
						</span>
						<input
							type="month"
							value={filters.exactMonth}
							onChange={(event) =>
								onChange({ ...filters, exactMonth: event.target.value })
							}
							className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2.5 text-sm text-[var(--text-main)] shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
						/>
					</label>
				) : (
					<>
						<label className="space-y-1.5 text-sm">
							<span className="flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
								<CalendarSearch size={14} aria-hidden="true" />
								{t.filters.fromMonth}
							</span>
							<input
								type="month"
								value={filters.fromMonth}
								onChange={(event) =>
									onChange({ ...filters, fromMonth: event.target.value })
								}
								className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2.5 text-sm text-[var(--text-main)] shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
							/>
						</label>

						<label className="space-y-1.5 text-sm">
							<span className="flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
								<CalendarSearch size={14} aria-hidden="true" />
								{t.filters.toMonth}
							</span>
							<input
								type="month"
								value={filters.toMonth}
								onChange={(event) =>
									onChange({ ...filters, toMonth: event.target.value })
								}
								className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2.5 text-sm text-[var(--text-main)] shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
							/>
						</label>
					</>
				)}
			</div>

			<div className="mt-5 flex flex-wrap items-center gap-2.5">
				<button
					type="button"
					onClick={onClear}
					disabled={loading}
					className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--text-main)] transition-colors hover:bg-[var(--brand-soft)]/40 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<RotateCcw size={14} aria-hidden="true" />
					{t.actions.clearFilters}
				</button>
				<PrimaryButton
					label={t.actions.applyFilters}
					icon={<Check size={14} />}
					onClick={onApply}
					disabled={loading}
				/>
			</div>
		</div>
	);
};
