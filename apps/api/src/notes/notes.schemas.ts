import { z } from 'zod';
import { clientId, hasChanges, NO_CHANGES } from '../shared/validation.js';

const title = z.string().trim().max(200);
const body = z.string().trim().max(20_000);
// The forms separate tags with a Latin or a Persian comma.
const tag = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .regex(/^[^,\u060c]*$/, 'must not contain a comma');
export const tags = z
  .array(tag)
  .overwrite((items) => [...new Set(items)])
  .max(20);
const pinned = z.boolean();

/** The database checks that the title and the body are not both empty. */
export const createNoteSchema = z.strictObject({
  ...clientId,
  title: title.default(''),
  body: body.default(''),
  tags: tags.default([]),
  pinned: pinned.default(false),
});
export type CreateNote = z.infer<typeof createNoteSchema>;

export const updateNoteSchema = z
  .strictObject({ title, body, tags, pinned })
  .partial()
  .refine(hasChanges, NO_CHANGES);
export type UpdateNote = z.infer<typeof updateNoteSchema>;

export const listNotesSchema = z.strictObject({
  search: z.string().trim().max(200).default(''),
  tag: z.string().trim().max(50).default(''),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListNotes = z.infer<typeof listNotesSchema>;
