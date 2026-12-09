import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../api/use-api';
import { ApiError, ERROR_CODES } from '../api/api-error';
import type { BookingQuery, CreateBookingInput } from '../api/types';

export const queryKeys = {
  rooms: ['rooms'] as const,
  bookingsAll: ['bookings'] as const,
  bookings: ({ date, roomId }: BookingQuery) =>
    ['bookings', date, roomId ?? 'all'] as const,
};

export function useRooms() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.rooms,
    queryFn: () => api.getRooms(),
    staleTime: Infinity,
  });
}

export function useBookings(query: BookingQuery) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.bookings(query),
    queryFn: () => api.getBookings(query),
  });
}

export function useCreateBooking() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookingInput) => api.createBooking(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.bookingsAll }),
  });
}

/** Errors meaning our list is stale → refetch so the row disappears. */
const STALE_LIST_ERRORS: string[] = [
  ERROR_CODES.BOOKING_ALREADY_CANCELLED,
  ERROR_CODES.BOOKING_NOT_FOUND,
];

export function useCancelBooking() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cancelCode }: { id: number; cancelCode: string }) =>
      api.cancelBooking(id, cancelCode),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.bookingsAll }),
    onError: (error) => {
      if (error instanceof ApiError && STALE_LIST_ERRORS.includes(error.code)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.bookingsAll });
      }
    },
  });
}
