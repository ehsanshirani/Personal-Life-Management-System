import messages from "@plms/shared/messages";
import { Alert } from "react-native";

/** Asks before something is deleted for good. */
export function confirmDelete(
  title: string,
  body: string,
  onConfirm: () => void,
): void {
  Alert.alert(title, body, [
    { text: messages.common.cancel, style: "cancel" },
    { text: messages.common.delete, style: "destructive", onPress: onConfirm },
  ]);
}
