import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
} from '@nestjs/common';
import { CurrentUserService } from '../users/current-user.service.js';
import { SessionsService } from './sessions.service.js';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

function parseTime(value: unknown): Date | undefined {
  if (value === undefined) return undefined;
  const time =
    typeof value === 'string' && ISO_UTC.test(value) ? new Date(value) : null;
  if (!time || Number.isNaN(time.getTime())) {
    throw new BadRequestException({
      code: 'INVALID_CLOCK_OUT_TIME',
      message: 'clockOut must be an ISO 8601 UTC time',
    });
  }
  return time;
}

@Controller('sessions')
export class SessionsController {
  constructor(
    private readonly sessions: SessionsService,
    private readonly currentUser: CurrentUserService,
  ) {}

  @Get('status')
  async status() {
    return this.sessions.status(await this.currentUser.get());
  }

  @Post('clock-in')
  @HttpCode(200)
  async clockIn() {
    const user = await this.currentUser.get();
    await this.sessions.clockIn(user);
    return this.sessions.status(user);
  }

  @Post('clock-out')
  @HttpCode(200)
  async clockOut(@Body() body?: { clockOut?: unknown }) {
    const time = parseTime(body?.clockOut);
    const user = await this.currentUser.get();
    await this.sessions.clockOut(user, time);
    return this.sessions.status(user);
  }
}
