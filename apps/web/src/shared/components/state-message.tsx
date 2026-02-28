type StateMessageProps = {
	title: string;
	description?: string;
	tone?: 'neutral' | 'error';
};

export const StateMessage = ({
	title,
	description,
	tone = 'neutral',
}: StateMessageProps) => {
	const toneClass =
		tone === 'error'
			? 'border-rose-200 bg-rose-50/90 text-rose-900'
			: 'border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-main)]';

	return (
		<div className={`rounded-xl border p-4 shadow-sm ${toneClass}`}>
			<p className="text-sm font-medium">{title}</p>
			{description ? (
				<p className="mt-1 text-sm opacity-85">{description}</p>
			) : null}
		</div>
	);
};
