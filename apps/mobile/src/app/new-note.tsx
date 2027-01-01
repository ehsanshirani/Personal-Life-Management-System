import { useHandoff } from "@/capture/use-handoff";
import { NoteForm } from "@/notes/note-form";

export default function NewNoteScreen() {
  const handoff = useHandoff();
  return (
    <NoteForm
      initialTitle={handoff?.capture.title}
      onSaved={handoff?.onSaved}
    />
  );
}
