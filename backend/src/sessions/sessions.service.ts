import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { User, WorkSession } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** After this long, a session was probably forgotten: ask, don't guess. */
export const MAX_OPEN_MS = 14 * 60 * 60 * 1000;

export interface SessionStatus {
  serverTime: Date;
  timeZone: string;
  open: WorkSession | null;
  /** From this moment on, clocking out needs a time from the user. */
  needsTimeAfter: Date | null;
  /** Sessions that started today, oldest first. */
  today: WorkSession[];
}

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async status(user: User): Promise<SessionStatus> {
    const now = new Date();
    const [{ start }] = await this.prisma.$queryRaw<{ start: Date }[]>`
      SELECT date_trunc('day', ${now}::timestamptz, ${user.timeZone}) AS start`;
    const [open, today] = await Promise.all([
      this.findOpen(user),
      this.prisma.workSession.findMany({
        where: { userId: user.id, clockIn: { gte: start } },
        orderBy: { clockIn: 'asc' },
      }),
    ]);
    return {
      serverTime: now,
      timeZone: user.timeZone,
      open,
      needsTimeAfter: open && new Date(open.clockIn.getTime() + MAX_OPEN_MS),
      today,
    };
  }

  async clockIn(user: User): Promise<void> {
    try {
      await this.prisma.workSession.create({
        data: { userId: user.id, clockIn: new Date() },
      });
    } catch (error) {
      // The partial unique index allows one open session per user.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'ALREADY_CLOCKED_IN',
          message: 'A session is already open',
        });
      }
      throw error;
    }
  }

  /** Does nothing when no session is open, so the first clock-out time stays. */
  async clockOut(user: User, manualTime?: Date): Promise<void> {
    const open = await this.findOpen(user);
    if (!open) return;

    const now = new Date();
    const needsTime = now.getTime() - open.clockIn.getTime() >= MAX_OPEN_MS;
    if (needsTime && !manualTime) {
      throw new ConflictException({
        code: 'CLOCK_OUT_TIME_REQUIRED',
        message: 'The session has been open too long; send the clock-out time',
      });
    }
    if (!needsTime && manualTime) {
      throw new BadRequestException({
        code: 'CLOCK_OUT_TIME_NOT_ALLOWED',
        message: 'The server sets the clock-out time for this session',
      });
    }
    if (manualTime && (manualTime <= open.clockIn || manualTime > now)) {
      throw new BadRequestException({
        code: 'INVALID_CLOCK_OUT_TIME',
        message: 'Clock-out must be after clock-in and not in the future',
      });
    }

    // Matching on clockOut keeps the first time if two requests race.
    await this.prisma.workSession.updateMany({
      where: { id: open.id, clockOut: null },
      data: { clockOut: manualTime ?? now, isManual: Boolean(manualTime) },
    });
  }

  private findOpen(user: User) {
    return this.prisma.workSession.findFirst({
      where: { userId: user.id, clockOut: null },
    });
  }
}
