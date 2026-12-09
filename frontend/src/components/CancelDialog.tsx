import { useEffect, useState, type FormEvent } from 'react';
import type { Booking } from '../api/types';
import { useCancelBooking } from '../hooks/queries';
import { formatBangkokTime } from '../lib/date';
import { getErrorMessage } from '../lib/error-messages';

interface CancelDialogProps {
  booking: Booking;
  roomName: string;
  onClose: () => void;
  onCancelled: (booking: Booking) => void;
}

export function CancelDialog({
  booking,
  roomName,
  onClose,
  onCancelled,
}: CancelDialogProps) {
  const [code, setCode] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const cancelBooking = useCancelBooking();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cancelCode = code.trim().toUpperCase();
    if (!cancelCode) {
      setInputError('กรุณากรอกรหัสยกเลิก');
      return;
    }
    cancelBooking.mutate(
      { id: booking.id, cancelCode },
      { onSuccess: (cancelled) => onCancelled(cancelled) },
    );
  };

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="cancel-dialog-title">ยกเลิกการจอง</h2>
        <p className="dialog-summary">
          {roomName} · {booking.bookerName} ·{' '}
          {formatBangkokTime(booking.startTime)} –{' '}
          {formatBangkokTime(booking.endTime)}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {cancelBooking.isError && (
            <div className="alert alert-error" role="alert">
              {getErrorMessage(cancelBooking.error)}
            </div>
          )}
          <div className="field">
            <label htmlFor="cancel-code">รหัสยกเลิก</label>
            <input
              id="cancel-code"
              type="text"
              className="code-input"
              autoFocus
              autoComplete="off"
              placeholder="XXXX-XXXX"
              value={code}
              aria-invalid={Boolean(inputError)}
              aria-describedby={inputError ? 'cancel-code-error' : undefined}
              onChange={(e) => {
                setCode(e.target.value);
                setInputError(null);
                cancelBooking.reset();
              }}
            />
            {inputError && (
              <p id="cancel-code-error" className="field-error">
                {inputError}
              </p>
            )}
          </div>
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              ปิด
            </button>
            <button
              type="submit"
              className="btn btn-danger"
              disabled={cancelBooking.isPending}
            >
              {cancelBooking.isPending ? 'กำลังยกเลิก…' : 'ยืนยันยกเลิก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
