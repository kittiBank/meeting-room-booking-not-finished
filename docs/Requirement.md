# Requirements — Meeting Room Booking System

**Status:** `[ ]` ยังไม่ทำ · `[~]` กำลังทำ · `[x]` เสร็จ
อัปเดตคอลัมน์ Status หลังทำเสร็จแต่ละข้อ

## Functional Requirements

| ID | Requirement | Acceptance Criteria | API | Status |
|---|---|---|---|---|
| FR-01 | ดูรายการห้องประชุม | แสดงห้องทั้งหมดที่ seed ไว้ให้เลือกตอนจอง | `GET /rooms` | [x] |
| FR-02 | จองห้องประชุม | กรอก ห้อง, ชื่อผู้จอง, วันเวลาเริ่ม, วันเวลาสิ้นสุด → บันทึกสำเร็จ (201) | `POST /bookings` | [x] |
| FR-03 | ห้ามจองซ้ำ | ห้องเดียวกันเวลาทับกัน → 409 `BOOKING_CONFLICT`; ต่อกันพอดีจองได้; คนละห้องจองได้ | `POST /bookings` | [x] |
| FR-04 | ดูรายการจองตามวันที่เลือก | เลือกวัน → แสดงการจองของวันนั้น เรียงตามเวลาเริ่ม (กรองตามห้องได้) | `GET /bookings?date=` | [x] |
| FR-05 | ยกเลิกการจอง (เฉพาะคนจอง) | จองสำเร็จได้ `cancelCode` → ใส่รหัสถูกยกเลิกได้ (200), รหัสผิด 403, ยกเลิกซ้ำ 409; ยกเลิกแล้วหายจากรายการและห้องว่างให้จองใหม่ได้ | `POST /bookings/:id/cancel` | [x] |

## Business Rules / Validation

| ID | Rule | Error | Status |
|---|---|---|---|
| BR-01 | ทุกฟิลด์ต้องกรอก, `bookerName` 1–100 ตัวอักษร | 400 `VALIDATION_ERROR` | [x] |
| BR-02 | `startTime` ต้องน้อยกว่า `endTime` | 400 `VALIDATION_ERROR` | [x] |
| BR-03 | `roomId` ต้องมีอยู่จริง | 404 `ROOM_NOT_FOUND` | [x] |
| BR-04 | Overlap = `newStart < existingEnd AND newEnd > existingStart` (ห้องเดียวกัน) | 409 `BOOKING_CONFLICT` | [x] |
| BR-05 | เก็บเวลาเป็น UTC, แสดงผล/ตีความ `date` เป็นเวลาไทย (Asia/Bangkok) | — | [x] |
| BR-06 | `cancelCode` สุ่ม, แสดงครั้งเดียวตอนจอง, DB เก็บเป็น hash, ไม่คืนใน GET | 403 `INVALID_CANCEL_CODE` | [x] |
| BR-07 | Soft delete: `status = CANCELLED` + `cancelledAt`; ไม่แสดงในรายการ, ไม่นับ overlap | 404 `BOOKING_NOT_FOUND` / 409 `BOOKING_ALREADY_CANCELLED` | [x] |

## Non-Functional / Setup

| ID | Item | Detail | Status |
|---|---|---|---|
| NF-01 | Project setup | monorepo `frontend/` + `backend/`, TypeScript strict | [x] |
| NF-02 | Database | PostgreSQL ผ่าน Docker Compose | [x] |
| NF-03 | Prisma schema + migration + seed ห้อง | ตาม `docs/data-model.md` | [x] |
| NF-04 | Response/Error format มาตรฐาน | ตาม `docs/api-spec.md` | [x] |
| NF-05 | Unit test overlap | เคส: ทับบางส่วน, ครอบทั้งช่วง, อยู่ข้างใน, ต่อกันพอดี, คนละห้อง | [x] |
| NF-06 | UI แสดง error จาก API | แสดงข้อความเมื่อ 400 / 403 / 404 / 409 (FE เสร็จกับ mock API — รอทดสอบกับ BE จริง) | [~] |

## Out of Scope (ตอนนี้)
แก้ไขการจอง · จำกัดเวลาทำการ · ห้ามจองย้อนหลัง/ยกเลิกย้อนหลัง · Login / Auth · CRUD ห้อง
