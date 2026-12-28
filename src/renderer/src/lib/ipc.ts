import type { HayatApi } from '@shared/ipc/api';

declare global {
  interface Window {
    readonly hayatApi: HayatApi | undefined;
  }
}

export function getHayatApi(): HayatApi {
  const api = window.hayatApi;
  if (!api) {
    throw new Error('The HAYAT preload API is unavailable.');
  }
  return api;
}
