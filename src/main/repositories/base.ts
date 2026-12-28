import type { DatabaseHandle } from '../db/connection';

export interface RepositoryContext {
  readonly handle: DatabaseHandle;
}

export function withTransaction<T>(handle: DatabaseHandle, fn: () => T): T {
  return handle.sqlite.transaction(fn)();
}
