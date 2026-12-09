import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsInt, IsString, Length } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { configureApp } from '../src/app.setup.js';
import { AppModule } from '../src/app.module.js';
import { AppException } from '../src/common/errors/app.exception.js';

class ProbeDto {
  @IsString()
  @Length(1, 5)
  name: string;

  @IsInt()
  count: number;
}

@Controller('probe')
class ProbeController {
  @Get()
  getOne(): { hello: string } {
    return { hello: 'world' };
  }

  @Get('list')
  getList(): number[] {
    return [1, 2];
  }

  @Post()
  create(@Body() dto: ProbeDto): { isDto: boolean; body: ProbeDto } {
    return { isDto: dto instanceof ProbeDto, body: dto };
  }

  @Get('app-error')
  appError(): never {
    throw new AppException(409, 'BOOKING_CONFLICT', 'ห้องนี้ถูกจองแล้ว');
  }

  @Get('crash')
  crash(): never {
    throw new Error('secret internal detail');
  }
}

describe('Common response/error format (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('success', () => {
    it('wraps an object in { data }', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ data: { hello: 'world' } });
    });

    it('wraps a list in { data: [...] }', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/list');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ data: [1, 2] });
    });

    it('serves routes only under the /api prefix', async () => {
      const res = await request(app.getHttpServer()).get('/probe');
      expect(res.status).toBe(404);
    });

    it('strips unknown fields (whitelist) and transforms body into the DTO class', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/probe')
        .send({ name: 'Bank', count: 2, hacker: true });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        data: { isDto: true, body: { name: 'Bank', count: 2 } },
      });
    });
  });

  describe('errors', () => {
    it('maps validation failures to 400 VALIDATION_ERROR with field details', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/probe')
        .send({ name: 'too long name', count: 'x' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
        message: expect.any(String),
        details: expect.arrayContaining([
          { field: 'name', message: expect.any(String) },
          { field: 'count', message: expect.any(String) },
        ]),
      });
      expect(res.body.details).toHaveLength(2);
    });

    it('maps malformed JSON to 400 VALIDATION_ERROR', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/probe')
        .set('Content-Type', 'application/json')
        .send('{"name":');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
        message: expect.any(String),
      });
    });

    it('formats AppException as { statusCode, error, message } without details', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/probe/app-error',
      );
      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        statusCode: 409,
        error: 'BOOKING_CONFLICT',
        message: 'ห้องนี้ถูกจองแล้ว',
      });
    });

    it('maps unknown errors to 500 INTERNAL_ERROR without leaking internals', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/crash');
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        statusCode: 500,
        error: 'INTERNAL_ERROR',
        message: expect.any(String),
      });
      expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
    });

    it('formats unknown routes as 404 in the standard error shape', async () => {
      const res = await request(app.getHttpServer()).get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        statusCode: 404,
        error: 'NOT_FOUND',
        message: expect.any(String),
      });
    });
  });
});
