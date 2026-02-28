import { useI18n } from '@core/i18n/hook';
import { FileText, UploadCloud } from 'lucide-react';
import { PrimaryButton } from '@shared/components/primary-button';
import { StateMessage } from '@shared/components/state-message';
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
		<section className="space-y-7">
			<div className="space-y-1">
				<h2 className="text-2xl font-semibold text-[var(--text-main)]">{t.upload.title}</h2>
				<p className="text-sm text-[var(--text-muted)]">{t.upload.subtitle}</p>
			</div>

			<div className="surface-panel rounded-2xl p-6">
				<input
					id="pdf-input"
					type="file"
					accept=".pdf,application/pdf"
					onChange={handleFileChange}
					className="sr-only"
				/>
				<label
					htmlFor="pdf-input"
					className="group block cursor-pointer rounded-2xl border-2 border-dashed border-[var(--surface-border)] bg-white/80 p-6 text-center transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/40 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--brand)]"
				>
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] transition-colors group-hover:bg-white">
						<UploadCloud size={22} aria-hidden="true" />
					</div>
					<p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
						{t.upload.inputLabel}
					</p>
					<p className="mt-1 text-sm text-[var(--text-muted)]">{t.upload.subtitle}</p>
				</label>

				{selectedFile ? (
					<div className="mt-4 rounded-xl border border-[var(--surface-border)] bg-white p-4 text-sm text-[var(--text-main)]">
						<div className="flex items-center gap-2">
							<span className="rounded-lg bg-[var(--brand-soft)] p-1.5 text-[var(--brand)]">
								<FileText size={16} aria-hidden="true" />
							</span>
							<p className="truncate font-semibold">{selectedFile.name}</p>
						</div>
						<p className="mt-2 text-[var(--text-muted)]">
							{t.labels.fileSize}: {formatFileSize(selectedFile.size)}
						</p>
							<p className="mt-1 text-[var(--text-muted)]">{t.upload.inputLabel}</p>
						<div className="mt-3">
							<PrimaryButton
								label={uploading ? t.upload.uploading : t.upload.submit}
								onClick={() => void handleSubmit()}
								disabled={uploading}
							/>
						</div>
						<button
							type="button"
							onClick={clearFile}
							className="mt-3 rounded-xl px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--brand-soft)]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
						>
							{t.actions.remove}
						</button>
					</div>
				) : null}
			</div>

			{validationError ? (
				<StateMessage tone="error" title={t.states.error} description={validationError} />
			) : null}
			{error ? (
				<StateMessage tone="error" title={t.states.error} description={error} />
			) : null}

			{previewUrl ? (
				<div className="surface-panel rounded-2xl p-4">
					<h3 className="mb-3 text-sm font-semibold text-[var(--text-main)]">
						{t.upload.previewTitle}
					</h3>
					<div className="h-[520px] overflow-hidden rounded-xl border border-[var(--surface-border)]">
						<iframe
							title={t.upload.previewFrameTitle}
							src={previewUrl}
							className="h-full w-full"
						/>
					</div>
				</div>
			) : null}

			{!selectedFile ? (
				<PrimaryButton
					label={uploading ? t.upload.uploading : t.upload.submit}
					onClick={() => void handleSubmit()}
					disabled={uploading}
				/>
			) : null}
		</section>
	);
};
