# Frontend — Meeting Room Booking

React + Vite + TypeScript · TanStack Query · Vitest + React Testing Library · oxlint + Prettier

```bash
cp .env.example .env   # first time
npm install
npm run dev            # http://localhost:5173
npm test               # vitest
npm run lint           # oxlint
npm run build          # tsc -b + vite build
```

## Mock vs real API
| env | ค่า | ผล |
|---|---|---|
| `VITE_USE_MOCK` | `true` (default) | ใช้ in-memory mock (`src/api/mock/`) — ไม่ต้องรัน BE, ข้อมูลรีเซ็ตเมื่อ reload |
| `VITE_USE_MOCK` | `false` | เรียก BE จริงที่ `VITE_API_URL` (default `/api`, Vite proxy → `VITE_PROXY_TARGET`) |

ข้อมูลตัวอย่างใน mock (การจองของวันนี้) ยกเลิกได้ด้วยรหัส `DEMO-1234`

## Structure
```
src/
├── api/          # types, ApiError, BookingApi contract, http-api, mock/ (in-memory + seed), ApiProvider
├── hooks/        # TanStack Query hooks (useRooms, useBookings, useCreateBooking, useCancelBooking)
├── lib/          # date (Bangkok ↔ UTC), form validation, error → Thai message
├── components/   # BookingForm, BookingList, BookingFilters, CancelDialog, CancelCodeNotice, Field
├── test/         # setup, render helper, fixtures
└── App.tsx
```
