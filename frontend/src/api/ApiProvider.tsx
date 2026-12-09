import type { ReactNode } from 'react';
import type { BookingApi } from './booking-api';
import { ApiContext } from './use-api';

/** Injects the API implementation (mock or HTTP) — tests pass their own. */
export function ApiProvider({
  api,
  children,
}: {
  api: BookingApi;
  children: ReactNode;
}) {
  return <ApiContext value={api}>{children}</ApiContext>;
}
