import { Module } from '@nestjs/common';
import { ExportController } from './export.controller.js';
import { ExportService } from './export.service.js';
import { ImportController } from './import.controller.js';
import { ImportService } from './import.service.js';

@Module({
  controllers: [ExportController, ImportController],
  providers: [ExportService, ImportService],
})
export class ExportModule {}
