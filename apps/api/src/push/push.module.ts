import { Module } from '@nestjs/common';
import { RemindersModule } from '../reminders/reminders.module.js';
import { PushDelivery } from './push-delivery.js';
import { PushKeys } from './push-keys.js';
import { PushScheduler } from './push-scheduler.js';
import { PushSender } from './push-sender.js';
import { PushController } from './push.controller.js';
import { PushService } from './push.service.js';

@Module({
  imports: [RemindersModule],
  controllers: [PushController],
  providers: [PushService, PushKeys, PushSender, PushDelivery, PushScheduler],
})
export class PushModule {}
