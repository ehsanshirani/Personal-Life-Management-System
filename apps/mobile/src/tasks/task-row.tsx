import Ionicons from "@expo/vector-icons/Ionicons";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { formatTags } from "@plms/shared/notes/tags";
import {
  formatTaskDetails,
  isOverdue,
  type Task,
} from "@plms/shared/tasks/types";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Button } from "@/ui/button";
import { CheckboxField } from "@/ui/fields";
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
  /** Without it, the row shows only the progress of a checklist. */
  onTick?: (index: number, done: boolean) => void;
}

export function TaskRow({
  task,
  today,
  disabled,
  onToggle,
  kind,
  onTick,
}: TaskRowProps) {
  const colors = useColors();
  const [showSteps, setShowSteps] = useState(false);
  const checked = task.status === "done";
  const isClosed = checked || task.status === "canceled";
  const details = [kind, formatTaskDetails(task), formatTags(task.tags)]
    .filter(Boolean)
    .join(" \u00b7 ");

  return (
    <View
      style={{
        flexDirection: "row",
        // The box stays beside the title when the checklist opens.
        alignItems: showSteps ? "flex-start" : "center",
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
        {onTick && task.checklist.length > 0 && (
          <>
            <View style={{ alignItems: "flex-start" }}>
              <Button
                variant="quiet"
                label={t.steps}
                accessibilityLabel={`${t.steps}: ${task.title}`}
                accessibilityState={{ expanded: showSteps }}
                aria-expanded={showSteps}
                onPress={() => setShowSteps(!showSteps)}
              />
            </View>
            {showSteps &&
              task.checklist.map((item, index) => (
                <CheckboxField
                  key={index}
                  label={item.text}
                  checked={item.done}
                  onChange={(done) => !disabled && onTick(index, done)}
                />
              ))}
          </>
        )}
      </View>
    </View>
  );
}
