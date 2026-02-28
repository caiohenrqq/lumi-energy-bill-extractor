import { useI18n } from '@core/i18n/hook';
import { BillListItem } from '@core/types/api-contract';
import { BillStatusBadge } from './bill-status-badge';

type BillDetailsPanelProps = {
	bill: BillListItem;
	onClose: () => void;
};

export const BillDetailsPanel = ({ bill, onClose }: BillDetailsPanelProps) => {
	const { t, formatCurrency, formatDate, formatKwh } = useI18n();

	return (
		<aside className="w-full rounded-2xl border border-slate-200 bg-white p-5 lg:w-[380px]">
			<div className="mb-4 flex items-start justify-between gap-3">
				<div>
					<h3 className="text-lg font-semibold text-slate-900">{t.details.title}</h3>
					<p className="text-sm text-slate-600">{bill.originalFilename}</p>
				</div>
				<button
					type="button"
					onClick={onClose}
					className="rounded-xl px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
				>
					{t.actions.close}
				</button>
			</div>

			<dl className="space-y-3 text-sm">
				<div>
					<dt className="text-slate-500">{t.labels.status}</dt>
					<dd className="mt-1">
						<BillStatusBadge status={bill.status} />
					</dd>
				</div>
				<div>
					<dt className="text-slate-500">{t.labels.referenceMonth}</dt>
					<dd className="mt-1 text-slate-900">
						{bill.referenceMonth ?? t.states.notAvailable}
					</dd>
				</div>
				<div>
					<dt className="text-slate-500">{t.labels.customerNumber}</dt>
					<dd className="mt-1 text-slate-900">
						{bill.customerNumber ?? t.states.notAvailable}
					</dd>
				</div>
				<div>
					<dt className="text-slate-500">{t.labels.createdAt}</dt>
					<dd className="mt-1 text-slate-900">{formatDate(bill.createdAt)}</dd>
				</div>
			</dl>

			<div className="mt-6 space-y-2">
				<h4 className="text-sm font-medium text-slate-800">
					{t.details.extractedTitle}
				</h4>
				<dl className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
					<div>
						<dt className="text-slate-500">{t.details.energyConsumption}</dt>
						<dd className="mt-1 text-slate-900">
							{bill.energyConsumptionKwh === null
								? t.states.notAvailable
								: formatKwh(bill.energyConsumptionKwh)}
						</dd>
					</div>
					<div>
						<dt className="text-slate-500">{t.details.compensatedEnergy}</dt>
						<dd className="mt-1 text-slate-900">
							{bill.compensatedEnergyKwh === null
								? t.states.notAvailable
								: formatKwh(bill.compensatedEnergyKwh)}
						</dd>
					</div>
					<div>
						<dt className="text-slate-500">{t.details.totalAmount}</dt>
						<dd className="mt-1 text-slate-900">
							{bill.totalAmountWithoutGdBrl === null
								? t.states.notAvailable
								: formatCurrency(bill.totalAmountWithoutGdBrl)}
						</dd>
					</div>
					<div>
						<dt className="text-slate-500">{t.details.gdSavings}</dt>
						<dd className="mt-1 text-slate-900">
							{bill.gdSavingsBrl === null
								? t.states.notAvailable
								: formatCurrency(bill.gdSavingsBrl)}
						</dd>
					</div>
				</dl>
			</div>
		</aside>
	);
};
