import { Body, Controller, Get, HttpCode, Put, Query } from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import { setBudgetSchema, type SetBudget } from './budgets.schemas.js';
import { BudgetsService } from './budgets.service.js';
import { summaryRangeSchema, type SummaryRange } from './finance.schemas.js';

@Controller('finance/budgets')
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  /** The limits that hold in a month, given as its first and last day. */
  @Get()
  findAll(
    @OwnerId() ownerId: string,
    @Query({ schema: summaryRangeSchema }) range: SummaryRange,
  ) {
    return this.budgets.findAll(ownerId, range);
  }

  /** Sets the limit from a month on, or ends the budget there. */
  @Put()
  @HttpCode(204)
  set(
    @OwnerId() ownerId: string,
    @Body({ schema: setBudgetSchema }) input: SetBudget,
  ) {
    return this.budgets.set(ownerId, input);
  }
}
