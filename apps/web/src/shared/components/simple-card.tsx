import { motion } from 'framer-motion';
import { ReactNode } from 'react';

type SimpleCardProps = {
	title: string;
	value: string;
	subtitle?: string;
	children?: ReactNode;
};

export const SimpleCard = ({
	title,
	value,
	subtitle,
	children,
}: SimpleCardProps) => {
	return (
		<motion.section
			variants={{
				hidden: { opacity: 0, y: 10 },
				visible: { opacity: 1, y: 0 },
			}}
			whileHover={{ y: -2 }}
			className="surface-panel rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-0.5"
		>
			<p className="text-sm text-[var(--text-muted)]">{title}</p>
			<p className="mt-2 text-2xl font-semibold text-[var(--text-main)]">
				{value}
			</p>
			{subtitle ? (
				<p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
			) : null}
			{children ? <div className="mt-4">{children}</div> : null}
		</motion.section>
	);
};
