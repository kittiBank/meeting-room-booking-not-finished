import { useState } from 'react';
import type { Booking, CreatedBooking } from './api/types';
import { BookingFilters } from './components/BookingFilters';
import { BookingForm } from './components/BookingForm';
import { BookingList } from './components/BookingList';
import { CancelCodeNotice } from './components/CancelCodeNotice';
import { CancelDialog } from './components/CancelDialog';
import { useRooms } from './hooks/queries';
import { formatBangkokTime, formatThaiDate, todayInBangkok } from './lib/date';
import { getErrorMessage } from './lib/error-messages';

interface AppProps {
  /** Shows a "mock data" badge + demo cancel code hint */
  mockHint?: string;
}

export function App({ mockHint }: AppProps) {
  const [date, setDate] = useState(() => todayInBangkok());
  const [roomFilter, setRoomFilter] = useState<number | undefined>();
  const [created, setCreated] = useState<CreatedBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const rooms = useRooms();

  const roomName = (id: number) =>
    rooms.data?.find((r) => r.id === id)?.name ?? `ห้อง #${id}`;

  const handleCreated = (booking: CreatedBooking, bookingDate: string) => {
    setCreated(booking);
    setStatusMessage(null);
    setDate(bookingDate); // show the day just booked
  };

  const handleCancelled = () => {
    setCancelTarget(null);
    setStatusMessage('ยกเลิกการจองเรียบร้อยแล้ว');
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>จองห้องประชุม</h1>
        {mockHint && (
          <span className="badge" title={mockHint}>
            Mock data · {mockHint}
          </span>
        )}
      </header>

      {rooms.isPending && (
        <p className="state" role="status">
          กำลังโหลดห้องประชุม…
        </p>
      )}
      {rooms.isError && (
        <div className="state state-error" role="alert">
          <p>{getErrorMessage(rooms.error)}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void rooms.refetch()}
          >
            ลองใหม่
          </button>
        </div>
      )}

      {rooms.data && (
        <main className="layout">
          <section className="card" aria-labelledby="form-title">
            <h2 id="form-title">จองห้อง</h2>
            {created && (
              <CancelCodeNotice
                cancelCode={created.cancelCode}
                summary={`${roomName(created.roomId)} · ${created.bookerName} · ${formatBangkokTime(created.startTime)} – ${formatBangkokTime(created.endTime)}`}
                onDismiss={() => setCreated(null)}
              />
            )}
            <BookingForm
              rooms={rooms.data}
              defaultDate={date}
              onCreated={handleCreated}
            />
          </section>

          <section className="card" aria-labelledby="list-title">
            <div className="card-header">
              <h2 id="list-title">รายการจอง</h2>
              <span className="muted">{formatThaiDate(date)}</span>
            </div>
            <BookingFilters
              date={date}
              roomId={roomFilter}
              rooms={rooms.data}
              onDateChange={setDate}
              onRoomChange={setRoomFilter}
            />
            {statusMessage && (
              <p className="alert alert-success" role="status">
                {statusMessage}
              </p>
            )}
            <BookingList
              date={date}
              roomId={roomFilter}
              rooms={rooms.data}
              onCancel={(booking) => {
                setStatusMessage(null);
                setCancelTarget(booking);
              }}
            />
          </section>
        </main>
      )}

      {cancelTarget && (
        <CancelDialog
          booking={cancelTarget}
          roomName={roomName(cancelTarget.roomId)}
          onClose={() => setCancelTarget(null)}
          onCancelled={handleCancelled}
        />
      )}
    </div>
  );
}
