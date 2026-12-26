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
import { AccountsService } from './accounts.service.js';
import {
  createAccountSchema,
  updateAccountSchema,
  type CreateAccount,
  type UpdateAccount,
} from './finance.schemas.js';

@Controller('finance/accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  findAll(@OwnerId() ownerId: string) {
    return this.accounts.findAll(ownerId);
  }

  @Get(':id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.accounts.findOne(ownerId, id);
  }

  @Post()
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createAccountSchema }) input: CreateAccount,
  ) {
    return this.accounts.create(ownerId, input);
  }

  @Patch(':id')
  update(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateAccountSchema }) input: UpdateAccount,
  ) {
    return this.accounts.update(ownerId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.accounts.remove(ownerId, id);
  }
}
