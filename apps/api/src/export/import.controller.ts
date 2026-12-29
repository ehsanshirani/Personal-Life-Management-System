import { Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { OwnerId } from '../shared/owner.js';
import { ImportService } from './import.service.js';
import { readJsonFile } from './read-json-file.js';

@Controller('import')
export class ImportController {
  constructor(private readonly imports: ImportService) {}

  /** Whether a restore is possible. */
  @Get()
  async status(@OwnerId() ownerId: string): Promise<{ isEmpty: boolean }> {
    return { isEmpty: await this.imports.isEmpty(ownerId) };
  }

  /** The body is read here, and so only for a signed-in user. */
  @Post()
  @HttpCode(204)
  async restore(
    @OwnerId() ownerId: string,
    @Req() request: Request,
  ): Promise<void> {
    await this.imports.restore(ownerId, await readJsonFile(request));
  }
}
