import { useI18n } from '@core/i18n/hook';
import { BillStatus } from '@core/types/api-contract';

type BillStatusBadgeProps = {
	status: BillStatus;
};

export const BillStatusBadge = ({ status }: BillStatusBadgeProps) => {
	const { t } = useI18n();
	const className =
		status === 'SUCCESS'
			? 'border-emerald-200 bg-emerald-50 text-emerald-700'
			: status === 'FAILURE'
				? 'border-rose-200 bg-rose-50 text-rose-700'
				: 'border-amber-200 bg-amber-50 text-amber-700';
	const label =
		status === 'SUCCESS'
			? t.bills.status.success
			: status === 'FAILURE'
				? t.bills.status.failure
				: t.bills.status.pending;

	return (
		<span
			className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide ${className}`}
		>
			{label}
		</span>
	);
};
