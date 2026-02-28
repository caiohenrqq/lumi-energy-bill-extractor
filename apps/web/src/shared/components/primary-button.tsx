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
			className={`rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${className}`}
			{...props}
		>
			{label}
		</button>
	);
};
