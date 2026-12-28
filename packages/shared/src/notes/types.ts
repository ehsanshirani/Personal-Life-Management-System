export interface Note {
  id: string;
  /** Can be empty, but not together with the body. */
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  /** Instants. */
  createdAt: string;
  updatedAt: string;
}

export interface NotePage {
  items: Note[];
  total: number;
}

/** One of the tags in use, for filters and suggestions. */
export interface NoteTag {
  name: string;
  count: number;
}
