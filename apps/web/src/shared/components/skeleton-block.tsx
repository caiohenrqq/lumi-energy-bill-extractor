type SkeletonBlockProps = {
	className?: string;
};

export const SkeletonBlock = ({ className = '' }: SkeletonBlockProps) => {
	return (
		<div
			className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`}
			aria-hidden="true"
		/>
	);
};
