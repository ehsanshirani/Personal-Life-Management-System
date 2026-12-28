import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { PlannedController } from './planned.controller.js';
import { PlannedService } from './planned.service.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  controllers: [
    AccountsController,
    CategoriesController,
    TransactionsController,
    PlannedController,
  ],
  providers: [
    AccountsService,
    CategoriesService,
    TransactionsService,
    PlannedService,
  ],
})
export class FinanceModule {}
