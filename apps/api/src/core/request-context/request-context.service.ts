import { AsyncLocalStorage } from 'node:async_hooks';

import { Injectable } from '@nestjs/common';

type RequestContextStore = {
	requestId: string;
};

@Injectable()
export class RequestContextService {
	private readonly storage = new AsyncLocalStorage<RequestContextStore>();

	runWithRequestId<T>(requestId: string, callback: () => T): T {
		return this.storage.run({ requestId }, callback);
	}

	getRequestId(): string | null {
		return this.storage.getStore()?.requestId ?? null;
	}
}
