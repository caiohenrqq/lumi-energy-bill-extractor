export const PROCESSING_STATUS = {
	PENDING: 'PENDING',
	SUCCESS: 'SUCCESS',
	FAILURE: 'FAILURE',
} as const;

export type ProcessingStatus =
	(typeof PROCESSING_STATUS)[keyof typeof PROCESSING_STATUS];
