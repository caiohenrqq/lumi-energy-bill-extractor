type SkeletonBlockProps = {
	className?: string;
};

export const SkeletonBlock = ({ className = '' }: SkeletonBlockProps) => {
	return (
		<div
			className={`animate-pulse rounded-xl bg-gradient-to-r from-slate-200/90 via-slate-100 to-slate-200/90 ${className}`}
			aria-hidden="true"
		/>
	);
};
