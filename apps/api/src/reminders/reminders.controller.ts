import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import {
  dismissReminderSchema,
  listRemindersSchema,
  type DismissReminder,
  type ListReminders,
} from './reminders.schemas.js';
import { RemindersService } from './reminders.service.js';

@Controller('reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get()
  findAll(
    @OwnerId() ownerId: string,
    @Query({ schema: listRemindersSchema }) query: ListReminders,
  ) {
    return this.reminders.findAll(ownerId, query);
  }

  @Post(':id/dismiss')
  @HttpCode(204)
  dismiss(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: dismissReminderSchema }) { through }: DismissReminder,
  ) {
    return this.reminders.dismiss(ownerId, id, through);
  }
}
