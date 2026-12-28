import messages from "@plms/shared/messages";
import { View } from "react-native";
import { useMutation } from "@/api/use-mutation";
import { Button } from "@/ui/button";
import { ErrorText } from "@/ui/card";
import { confirmDelete } from "@/ui/confirm-delete";
import { useCloseForm } from "@/ui/form-screen";

const t = messages.notes;

interface DeleteNoteButtonProps {
  id: string;
  disabled: boolean;
}

export function DeleteNoteButton({ id, disabled }: DeleteNoteButtonProps) {
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();

  async function remove() {
    if (await mutate({ method: "DELETE", path: `/notes/${id}` })) closeForm();
  }

  return (
    <View style={{ gap: 6 }}>
      <Button
        label={pending ? messages.common.deleting : t.deleteTitle}
        pending={pending}
        disabled={disabled}
        onPress={() => confirmDelete(t.deleteTitle, t.deleteBody, remove)}
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
