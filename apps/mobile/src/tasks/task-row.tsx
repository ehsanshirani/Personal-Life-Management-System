import Ionicons from "@expo/vector-icons/Ionicons";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  formatTaskDetails,
  isOverdue,
  type Task,
} from "@plms/shared/tasks/types";
import { Pressable, View } from "react-native";
import { Text } from "@/ui/text";
import { TOUCH, useColors } from "@/ui/theme";

const t = messages.tasks;

interface TaskRowProps {
  task: Task;
  today: IsoDate;
  disabled: boolean;
  onToggle: (done: boolean) => void;
  /** Says what the row is in a list with other things. */
  kind?: string;
}

export function TaskRow({
  task,
  today,
  disabled,
  onToggle,
  kind,
}: TaskRowProps) {
  const colors = useColors();
  const checked = task.status === "done";
  const isClosed = checked || task.status === "canceled";
  const details = [kind, formatTaskDetails(task)]
    .filter(Boolean)
    .join(" \u00b7 ");

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 8,
        paddingStart: 4,
        paddingEnd: 16,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${t.markDone} ${task.title}`}
        accessibilityState={{ checked, disabled }}
        aria-checked={checked}
        disabled={disabled}
        onPress={() => onToggle(!checked)}
        style={{
          width: TOUCH,
          height: TOUCH,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Ionicons
          name={checked ? "checkbox" : "square-outline"}
          size={24}
          color={checked ? colors.primary : colors.subtle}
        />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text
          weight="medium"
          color={isClosed ? "subtle" : "foreground"}
          style={isClosed && { textDecorationLine: "line-through" }}
        >
          {task.title}
        </Text>
        {details !== "" && (
          <Text size="small" color="subtle">
            {isOverdue(task, today) && (
              <Text size="small" weight="medium" color="danger">
                {`${t.overdue} \u00b7 `}
              </Text>
            )}
            {details}
          </Text>
        )}
      </View>
    </View>
  );
}
