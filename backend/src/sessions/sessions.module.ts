import { Module } from '@nestjs/common';
import { CurrentUserService } from '../users/current-user.service.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  controllers: [SessionsController],
  providers: [SessionsService, CurrentUserService],
})
export class SessionsModule {}
