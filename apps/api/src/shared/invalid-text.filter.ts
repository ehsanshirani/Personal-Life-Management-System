import { type ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { databaseErrorCode } from './database-errors.js';

const INVALID_TEXT = '22021';

/** PostgreSQL cannot store the character U+0000, in no text of any module. */
@Catch()
export class InvalidTextFilter extends BaseExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    super.catch(
      databaseErrorCode(error) === INVALID_TEXT
        ? new BadRequestException('A text has a character that is not allowed')
        : error,
      host,
    );
  }
}
