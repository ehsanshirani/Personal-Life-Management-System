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
  createNoteSchema,
  listNotesSchema,
  updateNoteSchema,
  type CreateNote,
  type ListNotes,
  type UpdateNote,
} from './notes.schemas.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  findAll(
    @OwnerId() ownerId: string,
    @Query({ schema: listNotesSchema }) query: ListNotes,
  ) {
    return this.notes.findAll(ownerId, query);
  }

  @Get('tags')
  findTags(@OwnerId() ownerId: string) {
    return this.notes.findTags(ownerId);
  }

  @Get(':id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.notes.findOne(ownerId, id);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createNoteSchema }) input: CreateNote,
  ) {
    return this.notes.create(ownerId, input);
  }

  @Patch(':id')
  update(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateNoteSchema }) input: UpdateNote,
  ) {
    return this.notes.update(ownerId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.notes.remove(ownerId, id);
  }
}
