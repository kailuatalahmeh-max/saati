import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import type { User } from './../src/generated/prisma/client.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { CurrentUserService } from './../src/users/current-user.service.js';

const HOUR = 60 * 60 * 1000;

describe('Sessions (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let user: User;

  // Each test gets its own user, so real local data is never touched.
  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CurrentUserService)
      .useValue({ get: () => Promise.resolve(user) })
      .compile();
    app = module.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    user = await prisma.user.create({
      data: { email: `${randomUUID()}@test.invalid` },
    });
  });

  afterEach(async () => {
    await prisma.user.delete({ where: { id: user.id } });
    await app.close();
  });

  const status = () => request(app.getHttpServer()).get('/sessions/status');
  const clockIn = () => request(app.getHttpServer()).post('/sessions/clock-in');
  const clockOut = (body?: object) =>
    request(app.getHttpServer()).post('/sessions/clock-out').send(body);
  const openSince = (ms: number) =>
    prisma.workSession.create({
      data: { userId: user.id, clockIn: new Date(Date.now() - ms) },
    });

  it('starts empty', async () => {
    const { body } = await status().expect(200);
    expect(body).toMatchObject({
      open: null,
      needsTimeAfter: null,
      today: [],
      timeZone: 'Asia/Hebron',
    });
  });

  it('clocks in and out, several times a day', async () => {
    const opened = await clockIn().expect(200);
    expect(opened.body.open.clockOut).toBeNull();
    const closed = await clockOut().expect(200);
    expect(closed.body.open).toBeNull();
    expect(closed.body.today[0]).toMatchObject({ isManual: false });
    expect(closed.body.today[0].clockOut).not.toBeNull();
    const again = await clockIn().expect(200);
    expect(again.body.today).toHaveLength(2);
  });

  it('allows only one of several simultaneous clock-ins', async () => {
    const results = await Promise.all([clockIn(), clockIn(), clockIn()]);
    expect(results.map((r) => r.status).toSorted((a, b) => a - b)).toEqual([
      200, 409, 409,
    ]);
    expect(results.find((r) => r.status === 409)?.body.code).toBe(
      'ALREADY_CLOCKED_IN',
    );
  });

  it('keeps the first clock-out time', async () => {
    await clockIn();
    const first = await clockOut().expect(200);
    const second = await clockOut().expect(200);
    expect(second.body.today).toEqual(first.body.today);
  });

  it('asks for the time when a session was left open', async () => {
    const session = await openSince(15 * HOUR);
    const refused = await clockOut().expect(409);
    expect(refused.body.code).toBe('CLOCK_OUT_TIME_REQUIRED');

    const time = new Date(session.clockIn.getTime() + 8 * HOUR);
    await clockOut({ clockOut: time.toISOString() }).expect(200);
    expect(
      await prisma.workSession.findUnique({ where: { id: session.id } }),
    ).toMatchObject({ clockOut: time, isManual: true });
  });

  it('rejects impossible clock-out times', async () => {
    const session = await openSince(15 * HOUR);
    const times = [
      session.clockIn.toISOString(),
      new Date(Date.now() + HOUR).toISOString(),
      'yesterday',
      null,
    ];
    for (const time of times) {
      const { body } = await clockOut({ clockOut: time }).expect(400);
      expect(body.code).toBe('INVALID_CLOCK_OUT_TIME');
    }
  });

  it('does not accept a typed time for a normal session', async () => {
    await openSince(HOUR);
    const { body } = await clockOut({
      clockOut: new Date().toISOString(),
    }).expect(400);
    expect(body.code).toBe('CLOCK_OUT_TIME_NOT_ALLOWED');
  });

  it('counts an overnight session on the day it started', async () => {
    await openSince(25 * HOUR);
    await prisma.workSession.updateMany({
      where: { userId: user.id },
      data: { clockOut: new Date() },
    });
    const { body } = await status().expect(200);
    expect(body.today).toEqual([]);
  });
});
