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
} from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import { CategoriesService } from './categories.service.js';
import {
  createCategorySchema,
  updateCategorySchema,
  type CreateCategory,
  type UpdateCategory,
} from './finance.schemas.js';

@Controller('finance/categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll(@OwnerId() ownerId: string) {
    return this.categories.findAll(ownerId);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createCategorySchema }) input: CreateCategory,
  ) {
    return this.categories.create(ownerId, input);
  }

  @Patch(':id')
  update(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateCategorySchema }) input: UpdateCategory,
  ) {
    return this.categories.update(ownerId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.categories.remove(ownerId, id);
  }
}
