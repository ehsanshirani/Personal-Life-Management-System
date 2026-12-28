import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { OwnerId } from '../shared/owner.js';
import { exportRangeSchema, type ExportRange } from './export.schemas.js';
import { ExportService } from './export.service.js';

@Controller('export')
export class ExportController {
  constructor(private readonly exports: ExportService) {}

  @Get('data.json')
  @Header('Cache-Control', 'no-store')
  async data(
    @OwnerId() ownerId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const data = await this.exports.allData(ownerId);
    response.attachment(`plms-data-${currentDate()}.json`);
    return data;
  }

  @Get('transactions.csv')
  @Header('Cache-Control', 'no-store')
  async transactions(
    @OwnerId() ownerId: string,
    @Query({ schema: exportRangeSchema }) range: ExportRange,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    const csv = await this.exports.transactionsCsv(ownerId, range);
    response.attachment(`plms-transactions-${currentDate()}.csv`);
    return csv;
  }
}

/** In UTC, like the time inside the JSON file. */
const currentDate = () => new Date().toISOString().slice(0, 10);
