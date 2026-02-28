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
		<div className="flex items-center gap-2">
			<label htmlFor="language-select" className="text-sm text-slate-600">
				{t.nav.language}
			</label>
			<select
				id="language-select"
				value={locale}
				onChange={(event) => onLocaleChange(event.target.value as Locale)}
				className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
			>
				<option value="pt-BR">PT-BR</option>
				<option value="en">EN</option>
			</select>
		</div>
	);
};
