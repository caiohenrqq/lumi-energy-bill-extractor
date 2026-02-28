import { useI18n } from '@core/i18n/hook';
import { Locale } from '@core/i18n/translations';

type LanguageSwitcherProps = {
	locale: Locale;
	onLocaleChange: (locale: Locale) => void;
};

export const LanguageSwitcher = ({
	locale,
	onLocaleChange,
}: LanguageSwitcherProps) => {
	const { t } = useI18n();

	return (
		<div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
			<label
				htmlFor="language-select"
				className="text-sm font-medium text-[var(--text-muted)]"
			>
				{t.nav.language}
			</label>
			<select
				id="language-select"
				value={locale}
				onChange={(event) => onLocaleChange(event.target.value as Locale)}
				className="min-w-[104px] rounded-xl border border-[var(--surface-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--text-main)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
			>
				<option value="pt-BR">PT-BR</option>
				<option value="en">EN</option>
			</select>
		</div>
	);
};
