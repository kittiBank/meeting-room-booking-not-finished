import type { BookingApi } from './booking-api';
import { createHttpApi } from './http-api';
import { createMockApi } from './mock/mock-api';
import { createDemoSeed } from './mock/seed';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

/** Pick implementation from env: VITE_USE_MOCK=false → real BE at VITE_API_URL. */
export function createApi(): BookingApi {
  return USE_MOCK
    ? createMockApi({ seed: createDemoSeed() })
    : createHttpApi(import.meta.env.VITE_API_URL ?? '/api');
}
