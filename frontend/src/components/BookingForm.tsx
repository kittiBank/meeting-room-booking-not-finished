import { useState, type FormEvent } from 'react';
import { ApiError, ERROR_CODES } from '../api/api-error';
import type { CreatedBooking, Room } from '../api/types';
import { useCreateBooking } from '../hooks/queries';
import { bangkokToUtcIso } from '../lib/date';
import { getErrorMessage } from '../lib/error-messages';
import {
  BOOKER_NAME_MAX,
  type BookingFormErrors,
  type BookingFormValues,
  validateBookingForm,
} from '../lib/validate-booking-form';
import { Field } from './Field';

interface BookingFormProps {
  rooms: Room[];
  defaultDate: string;
  onCreated: (booking: CreatedBooking, date: string) => void;
}

const emptyValues = (date: string): BookingFormValues => ({
  roomId: '',
  bookerName: '',
  date,
  startTime: '',
  endTime: '',
});

const FORM_FIELDS = new Set<string>([
  'roomId',
  'bookerName',
  'date',
  'startTime',
  'endTime',
]);

export function BookingForm({
  rooms,
  defaultDate,
  onCreated,
}: BookingFormProps) {
  const [values, setValues] = useState<BookingFormValues>(() =>
    emptyValues(defaultDate),
  );
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const createBooking = useCreateBooking();

  const update = (field: keyof BookingFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clientErrors = validateBookingForm(values);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    createBooking.mutate(
      {
        roomId: Number(values.roomId),
        bookerName: values.bookerName.trim(),
        startTime: bangkokToUtcIso(values.date, values.startTime),
        endTime: bangkokToUtcIso(values.date, values.endTime),
      },
      {
        onSuccess: (booking) => {
          onCreated(booking, values.date);
          setValues(emptyValues(values.date));
        },
        onError: (error) => {
          const fieldErrors = toFieldErrors(error);
          setErrors(fieldErrors);
          if (Object.keys(fieldErrors).length === 0) {
            setFormError(getErrorMessage(error));
          }
        },
      },
    );
  };

  return (
    <form className="booking-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      )}

      <Field id="booking-room" label="ห้อง" error={errors.roomId}>
        {(a11y) => (
          <select
            {...a11y}
            value={values.roomId}
            onChange={(e) => update('roomId', e.target.value)}
          >
            <option value="">— เลือกห้อง —</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
                {room.capacity ? ` (${room.capacity} คน)` : ''}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field id="booking-name" label="ชื่อผู้จอง" error={errors.bookerName}>
        {(a11y) => (
          <input
            {...a11y}
            type="text"
            autoComplete="name"
            maxLength={BOOKER_NAME_MAX + 20}
            value={values.bookerName}
            onChange={(e) => update('bookerName', e.target.value)}
          />
        )}
      </Field>

      <Field id="booking-date" label="วันที่" error={errors.date}>
        {(a11y) => (
          <input
            {...a11y}
            type="date"
            value={values.date}
            onChange={(e) => update('date', e.target.value)}
          />
        )}
      </Field>

      <div className="field-row">
        <Field id="booking-start" label="เวลาเริ่ม" error={errors.startTime}>
          {(a11y) => (
            <input
              {...a11y}
              type="time"
              step={60}
              value={values.startTime}
              onChange={(e) => update('startTime', e.target.value)}
            />
          )}
        </Field>
        <Field id="booking-end" label="เวลาสิ้นสุด" error={errors.endTime}>
          {(a11y) => (
            <input
              {...a11y}
              type="time"
              step={60}
              value={values.endTime}
              onChange={(e) => update('endTime', e.target.value)}
            />
          )}
        </Field>
      </div>
      <p className="hint">เวลาประเทศไทย (UTC+7)</p>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={createBooking.isPending}
      >
        {createBooking.isPending ? 'กำลังจอง…' : 'จองห้อง'}
      </button>
    </form>
  );
}

/** 400 details → errors under matching fields (API field names = form field names). */
function toFieldErrors(error: unknown): BookingFormErrors {
  if (
    !(error instanceof ApiError) ||
    error.code !== ERROR_CODES.VALIDATION_ERROR
  ) {
    return {};
  }
  const result: BookingFormErrors = {};
  for (const detail of error.details) {
    if (FORM_FIELDS.has(detail.field)) {
      result[detail.field as keyof BookingFormErrors] ??= detail.message;
    }
  }
  return result;
}
