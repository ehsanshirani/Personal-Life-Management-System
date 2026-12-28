import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import {
  createPlannedSchema,
  listDueSchema,
  recordPlannedSchema,
  replacePlannedSchema,
  skipPlannedSchema,
  type CreatePlanned,
  type ListDue,
  type PlannedInput,
  type RecordPlanned,
  type SkipPlanned,
} from './finance.schemas.js';
import { PlannedService } from './planned.service.js';

@Controller('finance/planned')
export class PlannedController {
  constructor(private readonly planned: PlannedService) {}

  @Get()
  findAll(@OwnerId() ownerId: string) {
    return this.planned.findAll(ownerId);
  }

  /** Every open due date in the range, also those after the next one. */
  @Get('due')
  findDue(
    @OwnerId() ownerId: string,
    @Query({ schema: listDueSchema }) range: ListDue,
  ) {
    return this.planned.findDue(ownerId, range);
  }

  @Get(':id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.planned.findOne(ownerId, id);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createPlannedSchema }) input: CreatePlanned,
  ) {
    return this.planned.create(ownerId, input);
  }

  @Put(':id')
  replace(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: replacePlannedSchema }) input: PlannedInput,
  ) {
    return this.planned.replace(ownerId, id, input);
  }

  /** Records the next due date as a transaction, and returns that transaction. */
  @Post(':id/record')
  record(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: recordPlannedSchema }) input: RecordPlanned,
  ) {
    return this.planned.record(ownerId, id, input);
  }

  /** Leaves the next due date out without a transaction. */
  @Post(':id/skip')
  @HttpCode(204)
  skip(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: skipPlannedSchema }) { dueOn }: SkipPlanned,
  ) {
    return this.planned.skip(ownerId, id, dueOn);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.planned.remove(ownerId, id);
  }
}
