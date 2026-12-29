import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { Request } from 'express';

/** Enough for about 50,000 transactions. */
const MAX_FILE_SIZE = 20 * 1024 * 1024;

/**
 * Nest reads a body of the type application/json before the guards run, up to
 * 100 kB. A file has another type, so it is still unread at this point.
 */
export async function readJsonFile(request: Request): Promise<unknown> {
  if (!request.is('application/octet-stream')) {
    throw new UnsupportedMediaTypeException(
      'The file must be sent as application/octet-stream',
    );
  }
  const chunks: Buffer[] = [];
  let size = 0;
  // Read to the end also when it is too large: a connection that closes during
  // the upload would hide the answer.
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_FILE_SIZE) chunks.push(chunk);
  }
  if (size > MAX_FILE_SIZE) {
    throw new PayloadTooLargeException('The file is too large');
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(
      Buffer.concat(chunks),
    );
    return JSON.parse(text);
  } catch {
    throw new BadRequestException('The file is not valid JSON');
  }
}
