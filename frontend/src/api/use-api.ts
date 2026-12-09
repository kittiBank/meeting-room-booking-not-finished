import { createContext, useContext } from 'react';
import type { BookingApi } from './booking-api';

export const ApiContext = createContext<BookingApi | null>(null);

export function useApi(): BookingApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside <ApiProvider>');
  return api;
}
