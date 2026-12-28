import messages from "@plms/shared/messages";
import type { Note } from "@plms/shared/notes/types";
import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import type { Api } from "@/api/client";
import { useLoad } from "@/api/use-load";
import { NoteForm } from "@/notes/note-form";
import { Button } from "@/ui/button";
import { useCloseForm } from "@/ui/form-screen";
import { LoadState, Screen } from "@/ui/screen";

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(
    (api: Api) => api.get<Note>(`/notes/${encodeURIComponent(id)}`),
    [id],
  );
  const { data, failed, reload } = useLoad(load);
  const closeForm = useCloseForm();

  if (data) return <NoteForm note={data} />;
  return (
    <Screen
      title={messages.notes.editTitle}
      action={
        <Button
          variant="quiet"
          label={messages.common.cancel}
          onPress={closeForm}
        />
      }
    >
      <LoadState failed={failed} hasData={false} onRetry={reload} />
    </Screen>
  );
}
