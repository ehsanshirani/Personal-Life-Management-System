import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';
import { BudgetsController } from './budgets.controller.js';
import { BudgetsService } from './budgets.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { PlannedController } from './planned.controller.js';
import { PlannedService } from './planned.service.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  controllers: [
    AccountsController,
    CategoriesController,
    TransactionsController,
    PlannedController,
    BudgetsController,
    ReportsController,
  ],
  providers: [
    AccountsService,
    CategoriesService,
    TransactionsService,
    PlannedService,
    BudgetsService,
    ReportsService,
  ],
})
export class FinanceModule {}
