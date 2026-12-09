# Data Model

Source of truth: `backend/prisma/schema.prisma` · เปลี่ยน schema ผ่าน `prisma migrate` เท่านั้น

## Room (`rooms`)
| Field | Type | Note |
|---|---|---|
| `id` | `Int` PK, autoincrement | |
| `name` | `VARCHAR(100)` unique | seed ใช้ `name` เป็น key ของ upsert |
| `capacity` | `Int?` | optional |

Seed (`prisma/seed.ts`): Room A (4), Room B (6), Room C (8), Board Room (12), Training Room (20) — รันซ้ำได้ (idempotent)

## Booking (`bookings`)
| Field | Column | Type | Note |
|---|---|---|---|
| `id` | `id` | `Int` PK, autoincrement | |
| `roomId` | `room_id` | `Int` FK → `rooms.id` | `ON DELETE RESTRICT` |
| `bookerName` | `booker_name` | `VARCHAR(100)` | 1–100 ตัวอักษร (validate ที่ DTO) |
| `startTime` | `start_time` | `TIMESTAMPTZ(3)` | เก็บ UTC |
| `endTime` | `end_time` | `TIMESTAMPTZ(3)` | เก็บ UTC |
| `status` | `status` | enum `BookingStatus` (`ACTIVE` \| `CANCELLED`) | default `ACTIVE` |
| `cancelCodeHash` | `cancel_code_hash` | `TEXT` | เก็บเฉพาะ hash ของ `cancelCode` |
| `cancelledAt` | `cancelled_at` | `TIMESTAMPTZ(3)?` | ตั้งเมื่อยกเลิก (soft delete) |
| `createdAt` | `created_at` | `TIMESTAMPTZ(3)` | default `now()` |

## Constraints & Indexes
- `bookings_room_id_status_start_time_end_time_idx` on `(room_id, status, start_time, end_time)` — ใช้ตอนเช็ก overlap และ list ตามวัน
- `CHECK (start_time < end_time)` (`bookings_start_before_end`) — safety net ระดับ DB; service ตรวจก่อนและตอบ 400 `VALIDATION_ERROR`
- Overlap **ไม่ได้** บังคับที่ DB — ตรวจใน `BookingsService.create` ภายใน transaction (Phase 4)

## Databases
| DB | ใช้กับ | env |
|---|---|---|
| `meeting_room` | dev | `backend/.env` |
| `meeting_room_test` | e2e test (สร้างโดย `docker/postgres/init`) | `backend/.env.test` |
