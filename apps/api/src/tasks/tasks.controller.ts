import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import {
  createTaskSchema,
  listTasksSchema,
  updateTaskSchema,
  type CreateTask,
  type ListTasks,
  type UpdateTask,
} from './tasks.schemas.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  findAll(
    @OwnerId() ownerId: string,
    @Query({ schema: listTasksSchema }) query: ListTasks,
  ) {
    return this.tasks.findAll(ownerId, query);
  }

  @Get('tags')
  findTags(@OwnerId() ownerId: string) {
    return this.tasks.findTags(ownerId);
  }

  @Get(':id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.findOne(ownerId, id);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createTaskSchema }) input: CreateTask,
  ) {
    return this.tasks.create(ownerId, input);
  }

  @Patch(':id')
  update(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateTaskSchema }) input: UpdateTask,
  ) {
    return this.tasks.update(ownerId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.remove(ownerId, id);
  }
}
