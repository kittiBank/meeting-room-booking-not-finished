import type { Room } from '../api/types';

interface BookingFiltersProps {
  date: string;
  roomId: number | undefined;
  rooms: Room[];
  onDateChange: (date: string) => void;
  onRoomChange: (roomId: number | undefined) => void;
}

export function BookingFilters({
  date,
  roomId,
  rooms,
  onDateChange,
  onRoomChange,
}: BookingFiltersProps) {
  return (
    <div className="filters">
      <div className="field">
        <label htmlFor="filter-date">วันที่</label>
        <input
          id="filter-date"
          type="date"
          value={date}
          required
          onChange={(e) => {
            if (e.target.value) onDateChange(e.target.value);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-room">ห้อง</label>
        <select
          id="filter-room"
          value={roomId ?? ''}
          onChange={(e) =>
            onRoomChange(e.target.value ? Number(e.target.value) : undefined)
          }
        >
          <option value="">ทุกห้อง</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
