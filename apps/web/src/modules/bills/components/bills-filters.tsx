import { useI18n } from '@core/i18n/hook';
import type { BillsFilters as BillsFiltersModel } from '../types/bills-filters';

type BillsFiltersProps = {
	filters: BillsFiltersModel;
	onChange: (next: BillsFiltersModel) => void;
	onApply: () => void;
	onClear: () => void;
	loading?: boolean;
};

export const BillsFilters = ({
	filters,
	onChange,
	onApply,
	onClear,
	loading = false,
}: BillsFiltersProps) => {
	const { t } = useI18n();

	return (
		<div className="surface-panel rounded-2xl p-4 sm:p-5">
			<div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
				<label className="space-y-1 text-sm">
					<span className="font-medium text-[var(--text-muted)]">
						{t.filters.customerNumber}
					</span>
					<input
						type="text"
						value={filters.customerNumber}
						onChange={(event) =>
							onChange({ ...filters, customerNumber: event.target.value })
						}
						placeholder={t.filters.customerNumberPlaceholder}
						className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
					/>
				</label>

				<label className="space-y-1 text-sm">
					<span className="font-medium text-[var(--text-muted)]">{t.filters.mode}</span>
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
						className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
					>
						<option value="range">{t.filters.modeRange}</option>
						<option value="exact">{t.filters.modeExact}</option>
					</select>
				</label>

				{filters.mode === 'exact' ? (
					<label className="space-y-1 text-sm">
						<span className="font-medium text-[var(--text-muted)]">
							{t.filters.exactMonth}
						</span>
						<input
							type="month"
							value={filters.exactMonth}
							onChange={(event) =>
								onChange({ ...filters, exactMonth: event.target.value })
							}
							className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
						/>
					</label>
				) : null}

				{filters.mode === 'range' ? (
					<label className="space-y-1 text-sm">
						<span className="font-medium text-[var(--text-muted)]">
							{t.filters.fromMonth}
						</span>
						<input
							type="month"
							value={filters.fromMonth}
							onChange={(event) =>
								onChange({ ...filters, fromMonth: event.target.value })
							}
							className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
						/>
					</label>
				) : null}

				{filters.mode === 'range' ? (
					<label className="space-y-1 text-sm">
						<span className="font-medium text-[var(--text-muted)]">
							{t.filters.toMonth}
						</span>
						<input
							type="month"
							value={filters.toMonth}
							onChange={(event) =>
								onChange({ ...filters, toMonth: event.target.value })
							}
							className="w-full rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
						/>
					</label>
				) : null}

				<div className="flex items-end gap-2">
					<button
						type="button"
						onClick={onClear}
						disabled={loading}
						className="rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--text-main)] transition-colors hover:bg-[var(--brand-soft)]/40 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{t.actions.clearFilters}
					</button>
					<button
						type="button"
						onClick={onApply}
						disabled={loading}
						className="rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-50"
					>
						{t.actions.applyFilters}
					</button>
				</div>
			</div>
		</div>
	);
};
