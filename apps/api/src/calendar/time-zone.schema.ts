import { z } from 'zod';
import { isTimeZone } from './time-zone.js';

export const timeZone = z
  .string()
  .max(64)
  .refine(isTimeZone, 'unknown time zone');
