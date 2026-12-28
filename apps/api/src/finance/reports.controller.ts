import { Controller, Get, Query } from '@nestjs/common';
import { OwnerId } from '../shared/owner.js';
import { monthlyReportSchema, type MonthlyReport } from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

@Controller('finance/reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('monthly')
  monthly(
    @OwnerId() ownerId: string,
    @Query({ schema: monthlyReportSchema }) query: MonthlyReport,
  ) {
    return this.reports.monthly(ownerId, query);
  }
}
