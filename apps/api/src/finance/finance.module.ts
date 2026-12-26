import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  controllers: [
    AccountsController,
    CategoriesController,
    TransactionsController,
  ],
  providers: [AccountsService, CategoriesService, TransactionsService],
})
export class FinanceModule {}
