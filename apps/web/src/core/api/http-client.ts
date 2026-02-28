import axios from 'axios';

const API_BASE_URL = (
	import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
).replace(/\/+$/, '');
export const REQUEST_TIMEOUT_CODE = 'REQUEST_TIMEOUT';

const getDefaultRequestErrorMessage = () => {
	const lang = document.documentElement.lang || window.navigator.language;
	if (lang.toLowerCase().startsWith('pt')) {
		return 'Erro inesperado na requisição.';
	}

	return 'Unexpected request error.';
};

const getTimeoutMessage = () => {
	const lang = document.documentElement.lang || window.navigator.language;
	if (lang.toLowerCase().startsWith('pt')) {
		return 'Tempo limite da requisição excedido.';
	}

	return 'Request timeout exceeded.';
};

export class ApiRequestError extends Error {
	public readonly code: string | null;
	public readonly status: number | null;

	constructor(message: string, code: string | null, status: number | null) {
		super(message);
		this.name = 'ApiRequestError';
		this.code = code;
		this.status = status;
	}
}

export const httpClient = axios.create({
	baseURL: API_BASE_URL,
	timeout: 20_000,
	headers: {
		'Content-Type': 'application/json',
	},
});

httpClient.interceptors.response.use(
	(response) => response,
	(error) => {
		const isTimeout = error.code === 'ECONNABORTED';
		const responseData = error.response?.data;
		const code =
			isTimeout
				? REQUEST_TIMEOUT_CODE
				: typeof responseData?.code === 'string'
				? responseData.code
				: typeof responseData?.error?.code === 'string'
					? responseData.error.code
					: null;
		const status =
			typeof error.response?.status === 'number' ? error.response.status : null;

		const message =
			(isTimeout ? getTimeoutMessage() : null) ??
			responseData?.message ??
			responseData?.error?.message ??
			getDefaultRequestErrorMessage();

		return Promise.reject(new ApiRequestError(message, code, status));
	},
);
