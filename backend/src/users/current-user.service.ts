import { Injectable } from '@nestjs/common';
import type { User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Stand-in until sign-in exists: everyone shares one local user.
 * Replace get() with the signed-in user; nothing else depends on this.
 */
@Injectable()
export class CurrentUserService {
  constructor(private readonly prisma: PrismaService) {}

  get(): Promise<User> {
    const email = 'local@saati.invalid';
    return this.prisma.user.upsert({
      where: { email },
      create: { email },
      update: {},
    });
  }
}
