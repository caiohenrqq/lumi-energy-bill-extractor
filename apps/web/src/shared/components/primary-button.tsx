import { HTMLMotionProps, motion } from 'framer-motion';
import { ReactNode } from 'react';

type PrimaryButtonProps = HTMLMotionProps<'button'> & {
	label: string;
	icon?: ReactNode;
};

export const PrimaryButton = ({
	label,
	icon,
	className = '',
	type = 'button',
	...props
}: PrimaryButtonProps) => {
	return (
		<motion.button
			type={type}
			whileHover={{ y: -1.5, scale: 1.01 }}
			whileTap={{ scale: 0.985 }}
			className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-300/30 transition-all hover:-translate-y-0.5 hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] ${className}`}
			{...props}
		>
			{icon ? <span aria-hidden="true">{icon}</span> : null}
			{label}
		</motion.button>
	);
};
