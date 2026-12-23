import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { ExtractController } from '../src/extract/extract.controller.js';
import { ExtractService } from '../src/extract/extract.service.js';
import { MatchController } from '../src/match/match.controller.js';
import { ReferenceController } from '../src/reference/reference.controller.js';
import { ReferenceService } from '../src/reference/reference.service.js';
import { rateLimitOptions } from '../src/rate-limit.js';

const dataset = JSON.parse(
  readFileSync(
    resolve(import.meta.dirname, '../../data/F5_Construction_Data.json'),
    'utf8',
  ),
);

@Module({
  imports: [ThrottlerModule.forRoot(rateLimitOptions('5', '2'))],
  controllers: [ReferenceController, MatchController, ExtractController],
  providers: [
    { provide: ReferenceService, useValue: { get: async () => dataset } },
    { provide: ExtractService, useValue: { draft: async () => null } },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
class RateLimitTestModule {}

describe('API rate limits (no database)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [RateLimitTestModule],
    }).compile();
    app = mod.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(() => app.close());

  it('limits a normal endpoint and sends Retry-After', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer()).get('/api/reference').expect(200);
    }
    const res = await request(app.getHttpServer())
      .get('/api/reference')
      .expect(429);
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('applies the additional extraction limit without blocking another route', async () => {
    for (let i = 0; i < 2; i++) {
      await request(app.getHttpServer())
        .post('/api/extract')
        .send({ text: 'I want to build a house in Dangkao' })
        .expect(503);
    }
    const res = await request(app.getHttpServer())
      .post('/api/extract')
      .send({ text: 'I want to build a house in Dangkao' })
      .expect(429);
    expect(Number(res.headers['retry-after-extract'])).toBeGreaterThan(0);
    await request(app.getHttpServer())
      .post('/api/match')
      .send({ confirmed: false })
      .expect(200);
  });
});
