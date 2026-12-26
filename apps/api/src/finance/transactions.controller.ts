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
  createTransactionSchema,
  listTransactionsSchema,
  summaryRangeSchema,
  updateTransactionSchema,
  type CreateTransaction,
  type ListTransactions,
  type SummaryRange,
  type TransactionInput,
} from './finance.schemas.js';
import { TransactionsService } from './transactions.service.js';

@Controller('finance')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get('summary')
  summary(
    @OwnerId() ownerId: string,
    @Query({ schema: summaryRangeSchema }) range: SummaryRange,
  ) {
    return this.transactions.summary(ownerId, range);
  }

  @Get('transactions')
  findAll(
    @OwnerId() ownerId: string,
    @Query({ schema: listTransactionsSchema }) query: ListTransactions,
  ) {
    return this.transactions.findAll(ownerId, query);
  }

  @Get('transactions/:id')
  findOne(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.transactions.findOne(ownerId, id);
  }

  @Post('transactions')
  create(
    @OwnerId() ownerId: string,
    @Body({ schema: createTransactionSchema }) input: CreateTransaction,
  ) {
    return this.transactions.create(ownerId, input);
  }

  @Put('transactions/:id')
  update(
    @OwnerId() ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateTransactionSchema }) input: TransactionInput,
  ) {
    return this.transactions.update(ownerId, id, input);
  }

  @Delete('transactions/:id')
  @HttpCode(204)
  remove(@OwnerId() ownerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.transactions.remove(ownerId, id);
  }
}
