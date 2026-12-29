import { Controller, Get, Query } from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import {
  cashFlowSchema,
  taskInsightsSchema,
  type CashFlow,
  type TaskInsights,
} from './insights.schemas.js';
import { InsightsService } from './insights.service.js';

@Controller('insights')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @Get('tasks')
  tasks(
    @OwnerId() ownerId: string,
    @Query({ schema: taskInsightsSchema }) query: TaskInsights,
  ) {
    return this.insights.tasks(ownerId, query);
  }

  @Get('cash-flow')
  cashFlow(
    @OwnerId() ownerId: string,
    @Query({ schema: cashFlowSchema }) query: CashFlow,
  ) {
    return this.insights.cashFlow(ownerId, query);
  }
}
