"use client";

import Link from "next/link";
import { useState } from "react";
import messages from "@plms/shared/messages";
import type { Note } from "@plms/shared/notes/types";
import { DeleteDialog, FormError } from "@/shared/components/dialog";
import {
  card,
  primaryButton,
  secondaryButton,
} from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { NoteCard } from "./note-card";
import { NoteForm } from "./note-form";

const t = messages.notes;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; note: Note } | null;

interface NoteListProps {
  notes: Note[];
  /** True when there is no note at all, not even outside the filter. */
  hasNone: boolean;
}

export function NoteList({ notes, hasNone }: NoteListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>
      <FormError message={error} />

      {notes.length === 0 ? (
        <div className={`${card} flex flex-col items-center gap-4 p-8`}>
          <p className="text-center text-subtle">
            {hasNone ? t.empty : t.noResults}
          </p>
          {!hasNone && (
            <Link href="/notes" className={secondaryButton}>
              {t.showAll}
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              disabled={pending}
              onTogglePin={() =>
                mutate({
                  method: "PATCH",
                  path: `/notes/${note.id}`,
                  body: { pinned: !note.pinned },
                })
              }
              onEdit={() => setDialog({ kind: "edit", note })}
              onDelete={() => setDialog({ kind: "delete", note })}
            />
          ))}
        </ul>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <NoteForm
          note={dialog.kind === "edit" ? dialog.note : undefined}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          path={`/notes/${dialog.note.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}
