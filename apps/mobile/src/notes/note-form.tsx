import messages from "@plms/shared/messages";
import { areTagsValid, formatTags, parseTags } from "@plms/shared/notes/tags";
import type { Note } from "@plms/shared/notes/types";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useMutation } from "@/api/use-mutation";
import { CheckboxField, TextField } from "@/ui/fields";
import { FormScreen, useCloseForm } from "@/ui/form-screen";
import { Text } from "@/ui/text";
import { DeleteNoteButton } from "./delete-note-button";

const t = messages.notes;

interface NoteFormProps {
  /** The one to edit. */
  note?: Note;
  /** Of a new note. */
  initialTitle?: string;
  onSaved?: () => void;
}

/** A new note, or the one to edit. */
export function NoteForm({ note, initialTitle = "", onSaved }: NoteFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => randomUUID());
  const [title, setTitle] = useState(note?.title ?? initialTitle);
  const [body, setBody] = useState(note?.body ?? "");
  const [tagText, setTagText] = useState(() => formatTags(note?.tags ?? []));
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [errors, setErrors] = useState<{ title?: string; tags?: string }>({});
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();

  async function submit() {
    const tags = parseTags(tagText);
    const hasContent = Boolean(title.trim() || body.trim());
    const hasValidTags = areTagsValid(tags);
    setErrors({
      title: hasContent ? undefined : t.contentRequired,
      tags: hasValidTags ? undefined : t.tagsInvalid,
    });
    if (!hasContent || !hasValidTags) return;
    const fields = { title, body, tags, pinned };
    const saved = await mutate(
      note
        ? { method: "PATCH", path: `/notes/${note.id}`, body: fields }
        : { method: "POST", path: "/notes", body: { id: newId, ...fields } },
      { conflict: t.conflict },
    );
    if (!saved) return;
    onSaved?.();
    closeForm();
  }

  return (
    <FormScreen
      title={note ? t.editTitle : t.new}
      pending={pending}
      error={error}
      onSubmit={submit}
      footer={note && <DeleteNoteButton id={note.id} disabled={pending} />}
    >
      <TextField
        label={t.name}
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        maxLength={200}
      />
      <TextField
        multiline
        minHeight={200}
        label={t.body}
        value={body}
        onChangeText={setBody}
        maxLength={20_000}
      />
      <TextField
        label={t.tags}
        value={tagText}
        onChangeText={setTagText}
        error={errors.tags}
        hint={
          <Text size="small" color="subtle">
            {t.tagsHint}
          </Text>
        }
      />
      <CheckboxField label={t.pinned} checked={pinned} onChange={setPinned} />
    </FormScreen>
  );
}
