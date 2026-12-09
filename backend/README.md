# Backend

ดูวิธีรันที่ [`../README.md`](../README.md) · API: [`../docs/api-spec.md`](../docs/api-spec.md)

```
src/
├── main.ts / app.setup.ts     # bootstrap + global prefix, CORS, pipe, filter, interceptor
├── common/                    # error format, ValidationPipe factory, { data } interceptor, Bangkok time
├── prisma/                    # PrismaService (global)
├── rooms/                     # GET /rooms
└── bookings/                  # POST /bookings, GET /bookings, POST /bookings/:id/cancel
test/                          # e2e (supertest, test DB)
```
