export const buildUploadedPdfUrl = (storageKey: string | null) => {
	if (!storageKey) {
		return null;
	}
	return `/uploads/${storageKey}`;
};
