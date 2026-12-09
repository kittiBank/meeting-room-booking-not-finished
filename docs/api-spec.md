# API Spec (สรุป)

Base URL: `/api` · JSON ทั้งหมด · เวลาเป็น ISO 8601 UTC (เช่น `2026-12-09T02:00:00.000Z`)

## Endpoints

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/rooms` | รายการห้องทั้งหมด |
| GET | `/bookings?date=YYYY-MM-DD&roomId=` | รายการจองของวันที่เลือก (`roomId` optional) เรียงตาม `startTime` |
| POST | `/bookings` | สร้างการจอง (คืน `cancelCode` ครั้งเดียว) |
| POST | `/bookings/:id/cancel` | ยกเลิกการจอง (ต้องใช้ `cancelCode`) |

> รายการจองและการเช็ก overlap นับเฉพาะ `status = ACTIVE`
>
> `date` ตีความตามเวลาไทย (Asia/Bangkok) → คืนการจองที่ทับกับช่วง 00:00–24:00 ของวันนั้น

### POST `/bookings` — Request body
```json
{
  "roomId": 1,
  "bookerName": "Bank",
  "startTime": "2026-12-09T02:00:00.000Z",
  "endTime": "2026-12-09T03:00:00.000Z"
}
```
Validation: ทุกฟิลด์ required · `bookerName` 1–100 ตัวอักษร (trim ก่อนตรวจ) · `startTime`/`endTime` เป็น ISO 8601 **ต้องมี timezone** (`Z` หรือ `+07:00`) · `startTime < endTime` · `roomId` ต้องมีอยู่จริง · ห้ามทับการจองอื่นในห้องเดียวกัน (ต่อกันพอดีได้)

### POST `/bookings/:id/cancel` — Request body
```json
{ "cancelCode": "K7Q2-M9XA" }
```
สำเร็จ → 200 คืน booking ที่ `status: "CANCELLED"` (soft delete)

`cancelCode` ไม่สนตัวพิมพ์เล็ก/ใหญ่ · ลำดับการตรวจ: ไม่พบ (404) → รหัสผิด (403) → ยกเลิกไปแล้ว (409) — ตรวจรหัสก่อนสถานะ เพื่อไม่ให้คนที่ไม่มีรหัสรู้สถานะการจอง

## Response Format

**Success**
```json
{
  "data": { "id": 10, "roomId": 1, "bookerName": "Bank",
            "startTime": "2026-12-09T02:00:00.000Z",
            "endTime": "2026-12-09T03:00:00.000Z",
            "status": "ACTIVE", "cancelledAt": null,
            "createdAt": "2026-12-09T01:00:00.000Z",
            "cancelCode": "K7Q2-M9XA" }
}
```
`cancelCode` มีเฉพาะใน response ของ `POST /bookings` เท่านั้น (ไม่คืนใน GET)
List → `{ "data": [ ... ] }`

**Error**
```json
{
  "statusCode": 409,
  "error": "BOOKING_CONFLICT",
  "message": "ห้องนี้ถูกจองแล้วในช่วงเวลาดังกล่าว",
  "details": [{ "field": "startTime", "message": "..." }]
}
```
`details` มีเฉพาะ validation error

## Status Codes

| Code | ใช้เมื่อ | `error` |
|---|---|---|
| 200 | GET / ยกเลิกสำเร็จ | — |
| 201 | สร้างการจองสำเร็จ | — |
| 400 | input ไม่ถูกต้อง (ขาดฟิลด์, format ผิด, `start >= end`, `date` ผิด) | `VALIDATION_ERROR` |
| 403 | `cancelCode` ไม่ถูกต้อง | `INVALID_CANCEL_CODE` |
| 404 | ไม่พบ `roomId` | `ROOM_NOT_FOUND` |
| 404 | ไม่พบการจอง `:id` | `BOOKING_NOT_FOUND` |
| 409 | เวลาทับกับการจองอื่นในห้องเดียวกัน | `BOOKING_CONFLICT` |
| 409 | การจองถูกยกเลิกไปแล้ว | `BOOKING_ALREADY_CANCELLED` |
| 500 | ข้อผิดพลาดภายในระบบ | `INTERNAL_ERROR` |
