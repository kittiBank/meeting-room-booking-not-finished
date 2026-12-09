# CLAUDE.md — Meeting Room Booking System

## Overview
ระบบจองห้องประชุม (โปรเจกต์ฝึก) — FE + BE อยู่ใน repo เดียว

**Features (MVP)**
1. จองห้อง: เลือกห้อง + ชื่อผู้จอง + วันเวลาเริ่ม + วันเวลาสิ้นสุด
2. ห้ามจองซ้ำ: ห้องเดียวกันห้ามมีช่วงเวลาทับกัน
3. ดูรายการจองของวันที่เลือก
4. ยกเลิกการจอง: เฉพาะคนจอง (ยืนยันด้วยรหัสยกเลิก)

**Business rules**
- ห้องประชุมมีหลายห้อง seed ไว้ใน DB (ไม่มีหน้า CRUD ห้อง)
- ไม่มี login — ผู้จองกรอกชื่อเป็น text
- `start < end` เสมอ
- Overlap = ห้องเดียวกัน และ `newStart < existingEnd AND newEnd > existingStart`
  → จองต่อกันพอดีได้ (09:00–10:00 กับ 10:00–11:00 ไม่ถือว่าซ้ำ)
- ตรวจ overlap ที่ Backend เสมอ (FE ตรวจซ้ำได้เพื่อ UX แต่ไม่ใช่แหล่งความจริง) → ตอบ `409 Conflict`
- ยกเลิก: สร้างการจองสำเร็จได้ `cancelCode` (แสดงครั้งเดียว, DB เก็บเป็น hash) → ใส่รหัสถูกจึงยกเลิกได้
- Soft delete: `status = CANCELLED` + `cancelledAt`; การจองที่ยกเลิกแล้วไม่แสดงในรายการ และไม่นับตอนเช็ก overlap
- เก็บเวลาเป็น UTC (`timestamptz`), แสดงผลเป็นเวลาท้องถิ่น (Asia/Bangkok)

**Out of scope (ตอนนี้)**: แก้ไขการจอง, จำกัดเวลาทำการ, ห้ามจองย้อนหลัง/ห้ามยกเลิกย้อนหลัง, auth

## Tech Stack
| Layer | Tech |
|---|---|
| Frontend | React (Vite, TypeScript) |
| Backend | NestJS 12 (TypeScript, ESM) — test: Vitest, lint: oxlint |
| Database | PostgreSQL |
| ORM | Prisma |
| Infra | Docker Compose (Postgres) |

## Project Structure
```
exam-meeting-room/
├── frontend/          # React app
├── backend/           # NestJS API (+ prisma/schema.prisma, seed)
├── docs/              # รายละเอียดเพิ่มเติม
├── docker-compose.yml
└── CLAUDE.md
```

## Docs
- `docs/Requirement.md` — requirement table + status tracking (อัปเดต status หลังทำแต่ละข้อ)
- `docs/plan-be.md`, `docs/plan-fe.md` — implementation plan แยก BE/FE (ติ๊ก checkbox เมื่อเสร็จ)
- `docs/api-spec.md` — endpoints, request/response, error codes
- `docs/data-model.md` — Prisma schema (Room, Booking) + index
(สร้างเมื่อเริ่มลงรายละเอียด)

## Coding Rules
**General**
- TypeScript strict ทั้ง FE/BE, ห้ามใช้ `any`
- ไฟล์/ฟังก์ชันเล็ก ทำหน้าที่เดียว; logic อยู่ใน service, controller แค่รับ-ส่ง
- เปลี่ยน schema ผ่าน `prisma migrate` เท่านั้น
- requirement ไม่ชัด → ถามก่อน อย่าเดา
- ทำเสร็จแต่ละข้อ → อัปเดต Status ใน `docs/Requirement.md`

**TDD**
- Red → Green → Refactor: เขียน test ที่ fail ก่อน แล้วค่อยเขียนโค้ดให้ผ่าน
- BE: unit test (Vitest) ทุก service method; e2e test ทุก endpoint (status code + response format)
- เคส overlap ต้องมี: ทับบางส่วน, ครอบทั้งช่วง, อยู่ข้างใน, ต่อกันพอดี (ผ่าน), คนละห้อง (ผ่าน)
- ห้ามแก้ test ให้ผ่านโดยไม่มีเหตุผล; test ต้องผ่านทั้งหมดก่อนถือว่าเสร็จ

**Validation**
- BE คือแหล่งความจริง: validate ด้วย DTO + `class-validator`, เปิด global `ValidationPipe({ whitelist: true, transform: true })`
- กฎข้ามฟิลด์ (`start < end`) และกฎที่ต้องใช้ DB (room มีจริง, overlap) ตรวจใน service
- Error ตอบตาม format/รหัสใน `docs/api-spec.md` เท่านั้น
- FE validate ซ้ำเพื่อ UX (required, start < end) แต่ต้องแสดง error จาก API ได้เสมอ
