import Ionicons from "@expo/vector-icons/Ionicons";
import { formatDate, today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { formatTags } from "@plms/shared/notes/tags";
import type { Note } from "@plms/shared/notes/types";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Text } from "@/ui/text";
import { TOUCH, useColors } from "@/ui/theme";

const t = messages.notes;

interface NoteRowProps {
  note: Note;
  disabled: boolean;
  onPin: (pinned: boolean) => void;
}

export function NoteRow({ note, disabled, onPin }: NoteRowProps) {
  const colors = useColors();
  const { id, title, body, tags, pinned } = note;
  const name = title || t.untitled;
  const details = [
    pinned && t.pinned,
    formatTags(tags),
    `${t.updatedOn} ${formatDate(today(new Date(note.updatedAt)))}`,
  ]
    .filter(Boolean)
    .join(" \u00b7 ");

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${messages.common.edit}: ${name}`}
        onPress={() => router.push({ pathname: "/note/[id]", params: { id } })}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: TOUCH,
          paddingStart: 16,
          paddingVertical: 12,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text weight="medium">{name}</Text>
        {body !== "" && <Text numberOfLines={2}>{body}</Text>}
        <Text size="small" color="subtle">
          {details}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pinned ? t.unpin : t.pin}: ${name}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onPin(!pinned)}
        style={{
          width: TOUCH,
          height: TOUCH,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Ionicons
          name={pinned ? "pin" : "pin-outline"}
          size={22}
          color={pinned ? colors.primary : colors.subtle}
        />
      </Pressable>
    </View>
  );
}
