import { apiService } from '@core/api/api-service';
import { ApiRequestError, REQUEST_TIMEOUT_CODE } from '@core/api/http-client';
import { useI18n } from '@core/i18n/hook';
import { useState } from 'react';

type UploadResult = {
	billId: string;
	duplicated: boolean;
};

export const useUploadBill = () => {
	const { t } = useI18n();
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const resolveErrorMessage = (caughtError: unknown) => {
		if (caughtError instanceof ApiRequestError) {
			if (caughtError.status === 413) {
				return t.errors.fileTooLarge;
			}

			switch (caughtError.code) {
				case 'INVALID_FILE_TYPE':
					return t.errors.invalidFileType;
				case 'EMPTY_FILE':
					return t.errors.emptyFile;
				case 'FILE_TOO_LARGE':
					return t.errors.fileTooLarge;
				case 'LLM_INVALID_RESPONSE':
					return t.errors.llmInvalidResponse;
				case 'LLM_PROVIDER_ERROR':
					return t.errors.llmProviderError;
				case 'VALIDATION_ERROR':
					return t.errors.validationError;
				case 'INTERNAL_SERVER_ERROR':
					return t.errors.internalServerError;
				case REQUEST_TIMEOUT_CODE:
					return t.errors.apiWakingUp;
				default:
					return caughtError.message || t.errors.unknown;
			}
		}

		if (caughtError instanceof Error) {
			return caughtError.message || t.errors.unknown;
		}

		return t.errors.unknown;
	};

	const upload = async (file: File): Promise<UploadResult | null> => {
		setUploading(true);
		setError(null);
		try {
			const response = await apiService.uploadBill(file);
			return { billId: response.id, duplicated: response.duplicated };
		} catch (caughtError) {
			setError(resolveErrorMessage(caughtError));
			return null;
		} finally {
			setUploading(false);
		}
	};

	return { upload, uploading, error };
};
