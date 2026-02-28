import { useI18n } from '@core/i18n/hook';
import { Locale } from '@core/i18n/translations';
import { ReactNode } from 'react';
import { AppTab } from '../../app';
import { LanguageSwitcher } from './language-switcher';

type AppShellProps = {
	activeTab: AppTab;
	locale: Locale;
	onTabChange: (tab: AppTab) => void;
	onLocaleChange: (locale: Locale) => void;
	children: ReactNode;
};

const tabOrder: AppTab[] = ['dashboard', 'bills', 'upload'];

export const AppShell = ({
	activeTab,
	locale,
	onTabChange,
	onLocaleChange,
	children,
}: AppShellProps) => {
	const { t } = useI18n();

	const labels: Record<AppTab, string> = {
		dashboard: t.nav.dashboard,
		bills: t.nav.bills,
		upload: t.nav.upload,
	};

	return (
		<div className="min-h-screen">
			<div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
				<header className="surface-panel mb-10 rounded-3xl p-5 sm:p-7">
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-1">
							<h1 className="text-2xl font-semibold text-[var(--text-main)]">
								{t.app.title}
							</h1>
							<p className="text-sm text-[var(--text-muted)]">{t.app.subtitle}</p>
						</div>
						<LanguageSwitcher locale={locale} onLocaleChange={onLocaleChange} />
					</div>

					<nav
						aria-label={t.nav.main}
						className="mt-7 flex flex-wrap gap-2 rounded-2xl bg-white/70 p-1.5"
					>
						{tabOrder.map((tab) => {
							const isActive = tab === activeTab;
							return (
								<button
									key={tab}
									type="button"
									onClick={() => onTabChange(tab)}
									className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] ${
										isActive
											? 'bg-[var(--text-main)] text-white shadow-lg shadow-slate-400/20'
											: 'bg-transparent text-[var(--text-muted)] hover:bg-white hover:text-[var(--text-main)]'
									}`}
								>
									{labels[tab]}
								</button>
							);
						})}
					</nav>
				</header>

				<main>{children}</main>
			</div>
		</div>
	);
};
