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
			? 'border-rose-200 bg-rose-50 text-rose-800'
			: 'border-slate-200 bg-white text-slate-800';

	return (
		<div className={`rounded-xl border p-4 ${toneClass}`}>
			<p className="text-sm font-medium">{title}</p>
			{description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
		</div>
	);
};
