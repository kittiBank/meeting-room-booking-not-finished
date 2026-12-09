# Implementation Plan — Backend (NestJS)

ทำตามลำดับ Phase · TDD: เขียน test ก่อนทุก step ที่มี logic · ติ๊ก `[x]` เมื่อเสร็จ + อัปเดต `docs/Requirement.md`

## Phase 0 — Setup (NF-01, NF-02)
- [x] `nest new backend` (Nest 12, ESM) + TypeScript strict + oxlint/Prettier
- [x] `docker-compose.yml` (PostgreSQL) + `.env.example` (`DATABASE_URL`)
- [x] Global prefix `/api`, CORS สำหรับ FE
- [x] Vitest unit + e2e (supertest) รันได้, ใช้ test DB แยก

## Phase 1 — Data Model (NF-03)
- [x] เขียน `docs/data-model.md`
- [x] Prisma schema: `Room(id, name, capacity?)`, `Booking(id, roomId, bookerName, startTime, endTime, status ACTIVE|CANCELLED, cancelCodeHash, cancelledAt?, createdAt)`
- [x] Index `Booking(roomId, status, startTime, endTime)`
- [x] `prisma migrate dev` + seed ห้อง 3–5 ห้อง
- [x] `PrismaService` (global module)

## Phase 2 — Common (NF-04)
- [x] Global `ValidationPipe({ whitelist, transform })` → map เป็น 400 `VALIDATION_ERROR` + `details`
- [x] Global exception filter → format `{ statusCode, error, message, details? }`
- [x] Response interceptor ห่อ `{ data }`
- [x] test: e2e ตรวจ format error/success

## Phase 3 — Rooms (FR-01)
- [x] test → `GET /rooms` คืนห้องทั้งหมด
- [x] `RoomsModule` (controller + service)

## Phase 4 — Create Booking (FR-02, FR-03, BR-01–04, NF-05)
- [x] test DTO validation (required, `bookerName` 1–100, ISO date)
- [x] test service: `start >= end` → 400
- [x] test service: room ไม่มี → 404 `ROOM_NOT_FOUND`
- [x] test service overlap 5 เคส: ทับบางส่วน / ครอบทั้งช่วง / อยู่ข้างใน → 409; ต่อกันพอดี / คนละห้อง → 201
- [x] test: create คืน `cancelCode`, DB เก็บเฉพาะ hash
- [x] Implement `BookingsService.create` — check overlap (เฉพาะ ACTIVE) + insert ใน transaction (กัน race condition) + สร้าง `cancelCode`
- [x] `POST /bookings` + e2e (201 / 400 / 404 / 409)

## Phase 5 — List Bookings by Date (FR-04, BR-05)
- [x] test: `date` ผิด format → 400
- [x] test: แปลง `date` (Asia/Bangkok) → ช่วง UTC `[00:00, 24:00)`, คืนการจองที่ทับช่วงนั้น เรียงตาม `startTime`
- [x] test: กรอง `roomId` (optional)
- [x] test: ไม่คืนการจองที่ CANCELLED และไม่คืน `cancelCode`
- [x] Implement `GET /bookings?date=&roomId=` + e2e

## Phase 5.5 — Cancel Booking (FR-05, BR-06, BR-07)
- [x] test DTO: `cancelCode` required
- [x] test service: ไม่พบ → 404 `BOOKING_NOT_FOUND`; รหัสผิด → 403 `INVALID_CANCEL_CODE`; ยกเลิกแล้ว → 409 `BOOKING_ALREADY_CANCELLED`
- [x] test service: รหัสถูก → `status = CANCELLED`, `cancelledAt` ถูกตั้ง
- [x] test: ยกเลิกแล้วจองช่วงเวลาเดิมห้องเดิมได้ (201)
- [x] Implement `POST /bookings/:id/cancel` (เทียบ hash แบบ constant-time) + e2e

## Phase 6 — Wrap-up
- [x] test ผ่านทั้งหมด + lint ผ่าน
- [x] README: วิธีรัน (docker, migrate, seed, test)
