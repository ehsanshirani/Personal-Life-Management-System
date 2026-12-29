import { Module } from '@nestjs/common';
import { AccountsService } from '../finance/accounts.service.js';
import { PlannedService } from '../finance/planned.service.js';
import { InsightsController } from './insights.controller.js';
import { InsightsService } from './insights.service.js';

@Module({
  controllers: [InsightsController],
  // The finance services only read here and keep no state of their own.
  providers: [InsightsService, AccountsService, PlannedService],
})
export class InsightsModule {}
