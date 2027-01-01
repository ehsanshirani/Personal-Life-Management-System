"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import { areTagsValid, formatTags, parseTags } from "@plms/shared/notes/tags";
import type { Note } from "@plms/shared/notes/types";
import { Dialog } from "@/shared/components/dialog";
import { CheckboxField, Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";

const t = messages.notes;

interface NoteFormProps {
  note?: Note;
  /** The title suggested for a new note. */
  defaultTitle?: string;
  /** Called before onClose when it is stored. */
  onSaved?: () => void;
  onClose: () => void;
}

export function NoteForm({
  note,
  defaultTitle = "",
  onSaved,
  onClose,
}: NoteFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(note?.title ?? defaultTitle);
  const [text, setText] = useState(note?.body ?? "");
  const [tagsText, setTagsText] = useState(formatTags(note?.tags ?? []));
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [submitted, setSubmitted] = useState(false);
  const { mutate, pending, error } = useMutation();
  const tags = parseTags(tagsText);
  const isEmpty = !title.trim() && !text.trim();
  const tagsValid = areTagsValid(tags);

  async function submit() {
    setSubmitted(true);
    if (isEmpty || !tagsValid) return;

    const body = { title, body: text, tags, pinned };
    const saved = note
      ? await mutate({ method: "PATCH", path: `/notes/${note.id}`, body })
      : await mutate({
          method: "POST",
          path: "/notes",
          body: { id: newId, ...body },
          conflict: t.conflict,
        });
    if (!saved) return;
    onSaved?.();
    onClose();
  }

  return (
    <Dialog title={note ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={title}
          onChange={setTitle}
          error={submitted && isEmpty ? t.contentRequired : undefined}
          maxLength={200}
          autoDir
        />
        <TextField
          multiline
          rows={10}
          label={t.body}
          value={text}
          onChange={setText}
          maxLength={20_000}
          autoDir
        />
        <TextField
          label={t.tags}
          hint={t.tagsHint}
          value={tagsText}
          onChange={setTagsText}
          error={submitted && !tagsValid ? t.tagsInvalid : undefined}
          autoDir
        />
        <CheckboxField label={t.pinned} checked={pinned} onChange={setPinned} />
      </Form>
    </Dialog>
  );
}
