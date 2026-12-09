import type { Booking, Room } from '../api/types';
import { useBookings } from '../hooks/queries';
import { bangkokDateOf, formatBangkokTime } from '../lib/date';
import { getErrorMessage } from '../lib/error-messages';

interface BookingListProps {
  date: string;
  roomId?: number;
  rooms: Room[];
  onCancel: (booking: Booking) => void;
}

export function BookingList({
  date,
  roomId,
  rooms,
  onCancel,
}: BookingListProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useBookings({
    date,
    roomId,
  });

  if (isPending) {
    return (
      <p className="state" role="status">
        กำลังโหลดรายการจอง…
      </p>
    );
  }

  if (isError) {
    return (
      <div className="state state-error" role="alert">
        <p>{getErrorMessage(error)}</p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void refetch()}
        >
          ลองใหม่
        </button>
      </div>
    );
  }

  if (data.length === 0) {
    return <p className="state">ไม่มีการจองในวันนี้</p>;
  }

  const roomName = (id: number) =>
    rooms.find((r) => r.id === id)?.name ?? `ห้อง #${id}`;

  return (
    <table className="booking-table" aria-busy={isFetching}>
      <thead>
        <tr>
          <th scope="col">เวลา</th>
          <th scope="col">ห้อง</th>
          <th scope="col">ผู้จอง</th>
          <th scope="col">
            <span className="visually-hidden">การทำงาน</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {data.map((booking) => (
          <tr key={booking.id}>
            <td className="time-cell">{formatRange(booking, date)}</td>
            <td>{roomName(booking.roomId)}</td>
            <td className="name-cell">{booking.bookerName}</td>
            <td className="action-cell">
              <button
                type="button"
                className="btn btn-ghost-danger"
                aria-label={`ยกเลิกการจองของ ${booking.bookerName}`}
                onClick={() => onCancel(booking)}
              >
                ยกเลิก
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** "09:00 – 10:00"; prefixes the date when a side falls on another day. */
function formatRange(booking: Booking, date: string): string {
  const part = (iso: string) => {
    const day = bangkokDateOf(iso);
    const time = formatBangkokTime(iso);
    if (day === date) return time;
    const [, month, dd] = day.split('-');
    return `${Number(dd)}/${Number(month)} ${time}`;
  };
  return `${part(booking.startTime)} – ${part(booking.endTime)}`;
}
