import type {
	BillsListResponse,
	BillUploadResponse,
	EnergyDashboardResponse,
	FinanceDashboardResponse,
	HealthResponse,
	LlmAttempt,
} from '@core/types/api-contract';
import { httpClient } from './http-client';

type ListBillsParams = {
	customerNumber?: string;
	from?: string;
	to?: string;
	referenceMonth?: string;
	limit?: number;
	cursor?: string;
};

type DashboardParams = {
	customerNumber?: string;
	from?: string;
	to?: string;
	referenceMonth?: string;
	groupBy?: string;
	limit?: number;
	cursor?: string;
};

export const apiService = {
	getHealth: async () => {
		const { data } = await httpClient.get<HealthResponse>('/health');
		return data;
	},

	uploadBill: async (file: File) => {
		const formData = new FormData();
		formData.append('file', file);

		const { data } = await httpClient.post<BillUploadResponse>(
			'/bills',
			formData,
			{
				timeout: 60_000,
				headers: { 'Content-Type': 'multipart/form-data' },
			},
		);

		return data;
	},

	listBills: async (params: ListBillsParams) => {
		const { data } = await httpClient.get<BillsListResponse>('/bills', {
			params,
		});
		return data;
	},

	retryBill: async (billId: string) => {
		const { data } = await httpClient.post<BillUploadResponse>(
			`/bills/${billId}/retry`,
			{
				confirm: true,
			},
		);
		return data;
	},

	listAttempts: async (billId: string) => {
		const { data } = await httpClient.get<LlmAttempt[]>(
			`/bills/${billId}/attempts`,
		);
		return data;
	},

	getEnergyDashboard: async (params: DashboardParams) => {
		const { data } = await httpClient.get<EnergyDashboardResponse>(
			'/dashboards/energy',
			{
				params,
			},
		);
		return data;
	},

	getFinanceDashboard: async (params: DashboardParams) => {
		const { data } = await httpClient.get<FinanceDashboardResponse>(
			'/dashboards/finance',
			{
				params,
			},
		);
		return data;
	},
};
