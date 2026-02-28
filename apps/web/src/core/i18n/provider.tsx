import React, { createContext, useCallback, useEffect, useState } from 'react';
import { Locale, translations } from './translations';

export type I18nContextType = {
	locale: Locale;
	setLocale: (locale: Locale) => void;
	t: (typeof translations)[Locale];
	formatCurrency: (value: number) => string;
	formatKwh: (value: number) => string;
	formatDate: (dateStr: string) => string;
};

export const I18nContext = createContext<I18nContextType | undefined>(
	undefined,
);

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
	const [locale, setLocaleState] = useState<Locale>(() => {
		const saved = localStorage.getItem('lumi-locale');
		if (saved === 'pt-BR' || saved === 'en') return saved;
		return 'pt-BR';
	});

	useEffect(() => {
		localStorage.setItem('lumi-locale', locale);
		document.documentElement.lang = locale;
	}, [locale]);

	const setLocale = (newLocale: Locale) => setLocaleState(newLocale);

	const formatCurrency = useCallback(
		(value: number) => {
			return new Intl.NumberFormat(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
				style: 'currency',
				currency: 'BRL',
			}).format(value);
		},
		[locale],
	);

	const formatKwh = useCallback(
		(value: number) => {
			return `${value.toLocaleString(locale === 'pt-BR' ? 'pt-BR' : 'en-US')} kWh`;
		},
		[locale],
	);

	const formatDate = useCallback(
		(dateStr: string) => {
			const date = new Date(dateStr);
			if (Number.isNaN(date.getTime())) {
				return dateStr;
			}
			return date.toLocaleDateString(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
			});
		},
		[locale],
	);

	const value = {
		locale,
		setLocale,
		t: translations[locale],
		formatCurrency,
		formatKwh,
		formatDate,
	};

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};
