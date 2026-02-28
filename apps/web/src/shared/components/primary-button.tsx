import { ButtonHTMLAttributes } from 'react';

type PrimaryButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	label: string;
};

export const PrimaryButton = ({
	label,
	className = '',
	type = 'button',
	...props
}: PrimaryButtonProps) => {
	return (
		<button
			type={type}
			className={`rounded-xl bg-[var(--brand)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-300/30 transition-all hover:-translate-y-0.5 hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] ${className}`}
			{...props}
		>
			{label}
		</button>
	);
};
