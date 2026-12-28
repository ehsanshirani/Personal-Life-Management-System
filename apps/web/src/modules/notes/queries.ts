import "server-only";
import { apiGet } from "@/shared/api";
import type { NotePage, NoteTag } from "@plms/shared/notes/types";

export const getNotes = (query: {
  search: string;
  tag: string;
  limit: number;
  offset: number;
}) => apiGet<NotePage>("/notes", query);

export const getNoteTags = () => apiGet<NoteTag[]>("/notes/tags");
