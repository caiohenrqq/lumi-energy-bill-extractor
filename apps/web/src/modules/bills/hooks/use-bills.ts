import { apiService } from '@core/api/api-service';
import { isTimeoutError, retryOnTimeout } from '@core/api/timeout-retry';
import { BillListItem } from '@core/types/api-contract';
import { useI18n } from '@core/i18n/hook';
import { useCallback, useEffect, useState } from 'react';
import type { BillsFilters } from '../types/bills-filters';
import { buildBillsQueryFilters } from '../utils/build-bills-query-filters';

const listLimit = 10;

export const useBills = (filters: BillsFilters) => {
	const { t } = useI18n();
	const [items, setItems] = useState<BillListItem[]>([]);
	const [nextCursor, setNextCursor] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [warmingUp, setWarmingUp] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const loadInitial = useCallback(async () => {
		const queryFilters = buildBillsQueryFilters(filters);
		setLoading(true);
		setWarmingUp(false);
		setError(null);
		try {
			const response = await retryOnTimeout(
				() => apiService.listBills({ ...queryFilters, limit: listLimit }),
				{
					retries: 2,
					delayMs: 12000,
					onRetry: () => setWarmingUp(true),
				},
			);
			setItems(response.items);
			setNextCursor(response.pageInfo.nextCursor);
		} catch (caughtError) {
			if (isTimeoutError(caughtError)) {
				setError(t.errors.apiWakingUp);
			} else {
				setError(caughtError instanceof Error ? caughtError.message : '');
			}
		} finally {
			setLoading(false);
			setWarmingUp(false);
		}
	}, [filters, t.errors.apiWakingUp]);

	const loadMore = useCallback(async () => {
		if (!nextCursor || loadingMore) return;
		const queryFilters = buildBillsQueryFilters(filters);
		setLoadingMore(true);
		setError(null);
		try {
			const response = await apiService.listBills({
				...queryFilters,
				limit: listLimit,
				cursor: nextCursor,
			});
			setItems((previous) => [...previous, ...response.items]);
			setNextCursor(response.pageInfo.nextCursor);
		} catch (caughtError) {
			setError(caughtError instanceof Error ? caughtError.message : '');
		} finally {
			setLoadingMore(false);
		}
	}, [filters, loadingMore, nextCursor]);

	useEffect(() => {
		void loadInitial();
	}, [loadInitial]);

	return {
		items,
		loading,
		warmingUp,
		error,
		hasMore: Boolean(nextCursor),
		loadingMore,
		refresh: loadInitial,
		loadMore,
	};
};
