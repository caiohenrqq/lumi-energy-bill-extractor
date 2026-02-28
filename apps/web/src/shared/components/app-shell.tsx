import { useI18n } from '@core/i18n/hook';
import { Locale } from '@core/i18n/translations';
import { motion } from 'framer-motion';
import { LayoutDashboard, ReceiptText, Upload } from 'lucide-react';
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
	const icons: Record<AppTab, ReactNode> = {
		dashboard: <LayoutDashboard size={15} />,
		bills: <ReceiptText size={15} />,
		upload: <Upload size={15} />,
	};

	return (
		<div className="min-h-screen">
			<div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
				<motion.header
					initial={{ opacity: 0, y: -12 }}
					animate={{ opacity: 1, y: 0 }}
					className="surface-panel relative mb-10 overflow-hidden rounded-3xl p-5 sm:p-7"
				>
					<motion.div
						aria-hidden="true"
						className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-[var(--brand-soft)]/80 blur-xl"
						animate={{ x: [0, 8, 0], y: [0, 6, 0] }}
						transition={{ duration: 8, repeat: Number.POSITIVE_INFINITY }}
					/>
					<motion.div
						aria-hidden="true"
						className="pointer-events-none absolute -bottom-10 right-24 h-20 w-20 rounded-full bg-blue-100/70 blur-xl"
						animate={{ x: [0, -10, 0], y: [0, -6, 0] }}
						transition={{ duration: 10, repeat: Number.POSITIVE_INFINITY }}
					/>
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-1">
							<h1 className="text-2xl font-semibold text-[var(--text-main)]">
								{t.app.title}
							</h1>
							<p className="text-sm text-[var(--text-muted)]">
								{t.app.subtitle}
							</p>
						</div>
						<LanguageSwitcher locale={locale} onLocaleChange={onLocaleChange} />
					</div>

					<nav
						aria-label={t.nav.main}
						className="mt-7 grid grid-cols-3 gap-2 rounded-2xl bg-white/70 p-1.5"
					>
						{tabOrder.map((tab) => {
							const isActive = tab === activeTab;
							return (
								<motion.button
									key={tab}
									type="button"
									onClick={() => onTabChange(tab)}
									whileHover={{ y: -1, scale: 1.01 }}
									whileTap={{ scale: 0.985 }}
									layout
									className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-center text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:px-4 sm:text-sm ${
										isActive
											? 'bg-[var(--text-main)] text-white shadow-lg shadow-slate-400/20'
											: 'bg-transparent text-[var(--text-muted)] hover:bg-white hover:text-[var(--text-main)]'
									}`}
								>
									{icons[tab]}
									{labels[tab]}
								</motion.button>
							);
						})}
					</nav>
				</motion.header>

				<main>{children}</main>
			</div>
		</div>
	);
};
