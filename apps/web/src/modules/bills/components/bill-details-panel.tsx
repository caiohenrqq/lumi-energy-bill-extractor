import { useI18n } from '@core/i18n/hook';
import { BillListItem } from '@core/types/api-contract';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { BillStatusBadge } from './bill-status-badge';

type BillDetailsPanelProps = {
	bill: BillListItem;
	onClose: () => void;
};

export const BillDetailsPanel = ({ bill, onClose }: BillDetailsPanelProps) => {
	const { t, formatCurrency, formatDate, formatKwh } = useI18n();

	return (
		<motion.aside
			initial={{ opacity: 0, x: 14 }}
			animate={{ opacity: 1, x: 0 }}
			exit={{ opacity: 0, x: 10 }}
			className="surface-panel w-full rounded-2xl p-5 lg:w-[380px]"
		>
			<div className="mb-4 flex items-start justify-between gap-3">
				<div>
					<h3 className="text-lg font-semibold text-[var(--text-main)]">
						{t.details.title}
					</h3>
					<p className="text-sm text-[var(--text-muted)]">
						{bill.originalFilename}
					</p>
				</div>
				<button
					type="button"
					onClick={onClose}
					className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
				>
					<X size={14} aria-hidden="true" />
					{t.actions.close}
				</button>
			</div>

			<dl className="space-y-3 text-sm">
				<div>
					<dt className="text-[var(--text-muted)]">{t.labels.status}</dt>
					<dd className="mt-1">
						<BillStatusBadge status={bill.status} />
					</dd>
				</div>
				<div>
					<dt className="text-[var(--text-muted)]">
						{t.labels.referenceMonth}
					</dt>
					<dd className="mt-1 text-[var(--text-main)]">
						{bill.referenceMonth ?? t.states.notAvailable}
					</dd>
				</div>
				<div>
					<dt className="text-[var(--text-muted)]">
						{t.labels.customerNumber}
					</dt>
					<dd className="mt-1 text-[var(--text-main)]">
						{bill.customerNumber ?? t.states.notAvailable}
					</dd>
				</div>
				<div>
					<dt className="text-[var(--text-muted)]">{t.labels.createdAt}</dt>
					<dd className="mt-1 text-[var(--text-main)]">
						{formatDate(bill.createdAt)}
					</dd>
				</div>
			</dl>

			<div className="mt-6 space-y-2">
				<h4 className="text-sm font-semibold text-[var(--text-main)]">
					{t.details.extractedTitle}
				</h4>
				<dl className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-white/75 p-3 text-sm">
					<div>
						<dt className="text-[var(--text-muted)]">
							{t.details.energyConsumption}
						</dt>
						<dd className="mt-1 text-[var(--text-main)]">
							{bill.energyConsumptionKwh === null
								? t.states.notAvailable
								: formatKwh(bill.energyConsumptionKwh)}
						</dd>
					</div>
					<div>
						<dt className="text-[var(--text-muted)]">
							{t.details.compensatedEnergy}
						</dt>
						<dd className="mt-1 text-[var(--text-main)]">
							{bill.compensatedEnergyKwh === null
								? t.states.notAvailable
								: formatKwh(bill.compensatedEnergyKwh)}
						</dd>
					</div>
					<div>
						<dt className="text-[var(--text-muted)]">
							{t.details.totalAmount}
						</dt>
						<dd className="mt-1 text-[var(--text-main)]">
							{bill.totalAmountWithoutGdBrl === null
								? t.states.notAvailable
								: formatCurrency(bill.totalAmountWithoutGdBrl)}
						</dd>
					</div>
					<div>
						<dt className="text-[var(--text-muted)]">{t.details.gdSavings}</dt>
						<dd className="mt-1 text-[var(--text-main)]">
							{bill.gdSavingsBrl === null
								? t.states.notAvailable
								: formatCurrency(bill.gdSavingsBrl)}
						</dd>
					</div>
				</dl>
			</div>
		</motion.aside>
	);
};
