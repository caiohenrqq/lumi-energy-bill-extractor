import { ReactNode } from 'react';

type SimpleCardProps = {
	title: string;
	value: string;
	subtitle?: string;
	children?: ReactNode;
};

export const SimpleCard = ({ title, value, subtitle, children }: SimpleCardProps) => {
	return (
		<section className="rounded-2xl border border-slate-200 bg-white p-6">
			<p className="text-sm text-slate-600">{title}</p>
			<p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
			{subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
			{children ? <div className="mt-4">{children}</div> : null}
		</section>
	);
};
