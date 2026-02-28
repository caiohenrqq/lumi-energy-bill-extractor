import { useI18n } from '@core/i18n/hook';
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
				<h2 className="text-2xl font-semibold text-slate-900">{t.upload.title}</h2>
				<p className="text-sm text-slate-600">{t.upload.subtitle}</p>
			</div>

			<div className="rounded-2xl border border-slate-200 bg-white p-6">
				<label htmlFor="pdf-input" className="mb-2 block text-sm font-medium text-slate-700">
					{t.upload.inputLabel}
				</label>
				<input
					id="pdf-input"
					type="file"
					accept=".pdf,application/pdf"
					onChange={handleFileChange}
					className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
				/>

				{selectedFile ? (
					<div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
						<p>{selectedFile.name}</p>
						<p className="text-slate-500">
							{t.labels.fileSize}: {formatFileSize(selectedFile.size)}
						</p>
						<button
							type="button"
							onClick={clearFile}
							className="mt-2 rounded-xl px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
				<div className="rounded-2xl border border-slate-200 bg-white p-4">
					<h3 className="mb-3 text-sm font-medium text-slate-800">
						{t.upload.previewTitle}
					</h3>
					<div className="h-[520px] overflow-hidden rounded-xl border border-slate-200">
						<iframe
							title={t.upload.previewFrameTitle}
							src={previewUrl}
							className="h-full w-full"
						/>
					</div>
				</div>
			) : null}

			<PrimaryButton
				label={uploading ? t.upload.uploading : t.upload.submit}
				onClick={() => void handleSubmit()}
				disabled={uploading}
			/>
		</section>
	);
};
