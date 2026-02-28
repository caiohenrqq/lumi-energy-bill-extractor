import { apiService } from '@core/api/api-service';
import { BillListItem } from '@core/types/api-contract';
import { useCallback, useEffect, useState } from 'react';

const listLimit = 10;

export const useBills = () => {
	const [items, setItems] = useState<BillListItem[]>([]);
	const [nextCursor, setNextCursor] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const loadInitial = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const response = await apiService.listBills({ limit: listLimit });
			setItems(response.items);
			setNextCursor(response.pageInfo.nextCursor);
		} catch (caughtError) {
			setError(caughtError instanceof Error ? caughtError.message : '');
		} finally {
			setLoading(false);
		}
	}, []);

	const loadMore = useCallback(async () => {
		if (!nextCursor || loadingMore) return;
		setLoadingMore(true);
		setError(null);
		try {
			const response = await apiService.listBills({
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
	}, [loadingMore, nextCursor]);

	useEffect(() => {
		void loadInitial();
	}, [loadInitial]);

	return {
		items,
		loading,
		error,
		hasMore: Boolean(nextCursor),
		loadingMore,
		refresh: loadInitial,
		loadMore,
	};
};
