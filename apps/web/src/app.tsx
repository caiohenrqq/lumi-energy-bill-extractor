import { useI18n } from '@core/i18n/hook';
import { I18nProvider } from '@core/i18n/provider';
import { Locale } from '@core/i18n/translations';
import { BillsSection } from '@modules/bills/components/bills-section';
import { UploadSection } from '@modules/bills/components/upload-section';
import { DashboardSection } from '@modules/dashboard/components/dashboard-section';
import { AppShell } from '@shared/components/app-shell';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

export type AppTab = 'dashboard' | 'bills' | 'upload';

const AppContent = () => {
	const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
	const [highlightedBillId, setHighlightedBillId] = useState<string | null>(
		null,
	);
	const [successMessage, setSuccessMessage] = useState<string | null>(null);
	const { locale, setLocale, t } = useI18n();

	const handleUploadSuccess = (billId: string, duplicated: boolean) => {
		setHighlightedBillId(billId);
		setSuccessMessage(
			duplicated ? t.upload.duplicatedRedirect : t.upload.successRedirect,
		);
		setActiveTab('bills');
	};

	useEffect(() => {
		if (!successMessage) {
			return;
		}

		const timeout = window.setTimeout(() => {
			setSuccessMessage(null);
		}, 5000);

		return () => window.clearTimeout(timeout);
	}, [successMessage]);

	return (
		<AppShell
			activeTab={activeTab}
			locale={locale}
			onLocaleChange={setLocale as (locale: Locale) => void}
			onTabChange={setActiveTab}
		>
			<AnimatePresence>
				{successMessage ? (
					<motion.div
						key={successMessage}
						initial={{ opacity: 0, y: -8, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -6 }}
						className="mb-7 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3 text-sm text-emerald-900 shadow-sm"
					>
						<div className="flex items-center justify-between gap-3">
							<span>{successMessage}</span>
							<button
								type="button"
								onClick={() => setSuccessMessage(null)}
								className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
							>
								<X size={12} aria-hidden="true" />
								{t.actions.dismiss}
							</button>
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>

			<AnimatePresence mode="wait">
				<motion.div
					key={activeTab}
					initial={{ opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -8 }}
				>
					{activeTab === 'dashboard' ? (
						<DashboardSection onGoToBills={() => setActiveTab('bills')} />
					) : null}
					{activeTab === 'bills' ? (
						<BillsSection
							highlightedBillId={highlightedBillId}
							onClearHighlightedBill={() => setHighlightedBillId(null)}
						/>
					) : null}
					{activeTab === 'upload' ? (
						<UploadSection onUploadSuccess={handleUploadSuccess} />
					) : null}
				</motion.div>
			</AnimatePresence>
		</AppShell>
	);
};

export const App = () => {
	return (
		<MotionConfig
			reducedMotion="user"
			transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
		>
			<I18nProvider>
				<AppContent />
			</I18nProvider>
		</MotionConfig>
	);
};
