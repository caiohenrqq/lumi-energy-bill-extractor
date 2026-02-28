import { useI18n } from '@core/i18n/hook';
import { PrimaryButton } from '@shared/components/primary-button';
import { StateMessage } from '@shared/components/state-message';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Trash2, UploadCloud, UploadIcon } from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import { useUploadBill } from '../hooks/use-upload-bill';
import { formatFileSize } from '../utils/format-file-size';

type UploadSectionProps = {
	onUploadSuccess: (billId: string, duplicated: boolean) => void;
};

export const UploadSection = ({ onUploadSuccess }: UploadSectionProps) => {
	const { t } = useI18n();
	const { upload, uploading, error } = useUploadBill();
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [validationError, setValidationError] = useState<string | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);

	useEffect(() => {
		if (!selectedFile) {
			setPreviewUrl(null);
			return;
		}
		const objectUrl = URL.createObjectURL(selectedFile);
		setPreviewUrl(objectUrl);
		return () => URL.revokeObjectURL(objectUrl);
	}, [selectedFile]);

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const candidate = event.target.files?.[0] ?? null;
		setValidationError(null);
		if (!candidate) {
			setSelectedFile(null);
			return;
		}
		const isPdf =
			candidate.type === 'application/pdf' ||
			candidate.name.toLowerCase().endsWith('.pdf');
		if (!isPdf) {
			setSelectedFile(null);
			setValidationError(t.errors.onlyPdfAllowed);
			return;
		}
		setSelectedFile(candidate);
	};

	const clearFile = () => {
		setSelectedFile(null);
		setValidationError(null);
	};

	const handleSubmit = async () => {
		if (!selectedFile) {
			setValidationError(t.errors.fileRequired);
			return;
		}
		const result = await upload(selectedFile);
		if (!result) return;
		clearFile();
		onUploadSuccess(result.billId, result.duplicated);
	};

	return (
		<motion.section
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className="space-y-8"
		>
			<div className="space-y-1">
				<h2 className="text-2xl font-semibold text-[var(--text-main)]">
					{t.upload.title}
				</h2>
				<p className="text-sm text-[var(--text-muted)]">{t.upload.subtitle}</p>
			</div>

			<motion.div
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				className="surface-panel rounded-2xl p-6 sm:p-7"
			>
				<input
					id="pdf-input"
					type="file"
					accept=".pdf,application/pdf"
					onChange={handleFileChange}
					className="sr-only"
				/>
				<motion.label
					htmlFor="pdf-input"
					whileHover={{ y: -2, scale: 1.005 }}
					className="group block cursor-pointer rounded-2xl border-2 border-dashed border-[var(--surface-border)] bg-white/80 p-6 text-center transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/40 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--brand)]"
				>
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] transition-colors group-hover:bg-white">
						<UploadCloud size={22} aria-hidden="true" />
					</div>
					<p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
						{t.upload.inputLabel}
					</p>
					<p className="mt-1 text-sm text-[var(--text-muted)]">
						{t.upload.subtitle}
					</p>
				</motion.label>

				<AnimatePresence>
					{selectedFile ? (
						<motion.div
							initial={{ opacity: 0, y: -6 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -6 }}
							className="mt-5 rounded-xl border border-[var(--surface-border)] bg-white p-5 text-sm text-[var(--text-main)]"
						>
							<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
								<div className="min-w-0 flex items-center gap-2.5">
									<span className="rounded-lg bg-[var(--brand-soft)] p-1.5 text-[var(--brand)]">
										<FileText size={16} aria-hidden="true" />
									</span>
									<p className="truncate font-semibold">{selectedFile.name}</p>
									<span className="shrink-0 text-xs text-[var(--text-muted)]">
										{formatFileSize(selectedFile.size)}
									</span>
								</div>
							<div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
								<button
									type="button"
									onClick={clearFile}
										className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--brand-soft)]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
									>
										<Trash2 size={12} aria-hidden="true" />
										{t.actions.remove}
									</button>
								<PrimaryButton
									label={uploading ? t.upload.uploading : t.upload.submit}
									icon={<UploadIcon size={14} />}
									className="w-full sm:w-auto"
									onClick={() => void handleSubmit()}
									disabled={uploading}
								/>
							</div>
						</div>
						</motion.div>
					) : null}
				</AnimatePresence>
			</motion.div>

			{validationError ? (
				<StateMessage
					tone="error"
					title={t.states.error}
					description={validationError}
				/>
			) : null}
			{error ? (
				<StateMessage tone="error" title={t.states.error} description={error} />
			) : null}

			<AnimatePresence>
				{previewUrl ? (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 8 }}
						className="surface-panel rounded-2xl p-4"
					>
						<h3 className="mb-3 text-sm font-semibold text-[var(--text-main)]">
							{t.upload.previewTitle}
						</h3>
						<div className="h-[340px] overflow-hidden rounded-xl border border-[var(--surface-border)] sm:h-[520px]">
							<iframe
								title={t.upload.previewFrameTitle}
								src={previewUrl}
								className="h-full w-full"
							/>
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>
		</motion.section>
	);
};
