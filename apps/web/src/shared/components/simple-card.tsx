import { ReactNode } from 'react';

type SimpleCardProps = {
	title: string;
	value: string;
	subtitle?: string;
	children?: ReactNode;
};

export const SimpleCard = ({ title, value, subtitle, children }: SimpleCardProps) => {
	return (
		<section className="surface-panel rounded-2xl p-6">
			<p className="text-sm text-[var(--text-muted)]">{title}</p>
			<p className="mt-2 text-2xl font-semibold text-[var(--text-main)]">{value}</p>
			{subtitle ? <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p> : null}
			{children ? <div className="mt-4">{children}</div> : null}
		</section>
	);
};
