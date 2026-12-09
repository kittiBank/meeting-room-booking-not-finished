# Implementation Plan — Frontend (React)

เริ่มได้หลัง BE Phase 2 (รู้ response format แล้ว) · ติ๊ก `[x]` เมื่อเสร็จ + อัปเดต `docs/Requirement.md`

> **สถานะ:** Phase 0–4 ทำเสร็จโดยใช้ **mock API** (in-memory, `src/api/mock/`) ที่ทำตาม contract ใน `docs/api-spec.md`
> สลับไป BE จริงด้วย `VITE_USE_MOCK=false` ใน `frontend/.env` — เหลือ Phase 5 (ทดสอบกับ BE จริง)

## Phase 0 — Setup (NF-01)
- [x] `npm create vite` (React + TS) + TypeScript strict + oxlint/Prettier (ใช้ oxlint ตาม template + ให้ตรงกับ BE)
- [x] Vitest + React Testing Library
- [x] `.env` → `VITE_API_URL`, `VITE_USE_MOCK`, dev proxy `/api` → BE (`VITE_PROXY_TARGET`)

## Phase 1 — API Layer (NF-04)
- [x] Types: `Room`, `Booking`, `ApiError` ตาม `docs/api-spec.md`
- [x] API client (fetch wrapper): unwrap `{ data }`, throw `ApiError` เมื่อ error
- [x] Mock API (in-memory) implement `BookingApi` เดียวกัน: validation 400, overlap 409, cancel 403/409, 404, soft delete
- [x] Data fetching ด้วย TanStack Query (`useRooms`, `useBookings(date, roomId)`, `useCreateBooking`, `useCancelBooking`)
- [x] Date helper: แปลงเวลาไทย ↔ UTC ISO (BR-05) + unit test

## Phase 2 — Booking List by Date (FR-04)
- [x] Date picker (default = วันนี้) + filter ห้อง (optional)
- [x] ตารางรายการจอง: ห้อง, ผู้จอง, เริ่ม–สิ้นสุด (เวลาไทย) เรียงตามเวลา
- [x] Loading / Empty / Error state
- [x] test: แสดงรายการ, empty state

## Phase 3 — Booking Form (FR-01, FR-02)
- [x] Form: เลือกห้อง (จาก `GET /rooms`), ชื่อผู้จอง, วันที่, เวลาเริ่ม, เวลาสิ้นสุด
- [x] Client validation: required, ชื่อ ≤ 100, `start < end`
- [x] Submit → `POST /bookings` → สำเร็จ: แสดง `cancelCode` ชัดๆ + ปุ่ม copy + เตือนว่าแสดงครั้งเดียว, เคลียร์ฟอร์ม + refetch รายการวันนั้น
- [x] test: validation, submit สำเร็จ

## Phase 3.5 — Cancel Booking (FR-05)
- [x] ปุ่ม "ยกเลิก" ในแต่ละแถวของรายการ → dialog กรอก `cancelCode`
- [x] Submit → `POST /bookings/:id/cancel` → สำเร็จ: ปิด dialog + refetch
- [x] test: ยกเลิกสำเร็จ, รหัสผิด

## Phase 4 — Error Handling (FR-03, NF-06)
- [x] 409 `BOOKING_CONFLICT` → ข้อความ "ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว"
- [x] 403 `INVALID_CANCEL_CODE` → "รหัสยกเลิกไม่ถูกต้อง"
- [x] 409 `BOOKING_ALREADY_CANCELLED` → "การจองนี้ถูกยกเลิกไปแล้ว" + refetch
- [x] 400 → แสดง `details` ใต้ฟิลด์ที่เกี่ยวข้อง
- [x] 404 / 500 → แสดงข้อความทั่วไป
- [x] test: แสดง error แต่ละ status

## Phase 5 — Wrap-up
- [ ] ทดสอบ flow จริงกับ BE: จอง → เห็นในรายการ → จองซ้ำ → เห็น error → ยกเลิกด้วยรหัส → หายจากรายการ → จองช่วงเดิมได้ (flow เดียวกันผ่านแล้วกับ mock: `src/App.test.tsx`)
- [x] test + lint ผ่านทั้งหมด
