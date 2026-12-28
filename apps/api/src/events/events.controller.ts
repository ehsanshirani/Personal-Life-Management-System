import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Post,
  Query,
} from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import {
  createEventSchema,
  listEventsSchema,
  replaceEventSchema,
  type CreateEvent,
  type ListEvents,
  type EventFields,
} from './events.schemas.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findOccurrences(
    @OwnerId() ownerId: string,
    @Query({ schema: listEventsSchema }) query: ListEvents,
  ) {
    return this.events.findOccurrences(ownerId, query);
  }

  @Get(':id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.findOne(ownerId, id);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createEventSchema }) input: CreateEvent,
  ) {
    return this.events.create(ownerId, input);
  }

  @Put(':id')
  replace(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: replaceEventSchema }) input: EventFields,
  ) {
    return this.events.replace(ownerId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.remove(ownerId, id);
  }
}
