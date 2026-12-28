import { z } from 'zod';

/** Clients may choose the id, so that retrying a request cannot record it twice. */
export const clientId = { id: z.uuid().optional() };

/** For partial updates: refine(hasChanges, NO_CHANGES). */
export const hasChanges = (input: object) => Object.keys(input).length > 0;
export const NO_CHANGES = 'must change at least one field';
