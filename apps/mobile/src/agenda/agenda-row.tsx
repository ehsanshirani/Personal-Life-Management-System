import Ionicons from "@expo/vector-icons/Ionicons";
import type { AgendaItem } from "@plms/shared/agenda/agenda";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { formatRecurrence, formatTime } from "@plms/shared/events/types";
import { currencyOf } from "@plms/shared/finance/transaction-input";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import type { Task } from "@plms/shared/tasks/types";
import { router } from "expo-router";
import type { ComponentProps, PropsWithChildren } from "react";
import { View } from "react-native";
import { AMOUNT_COLOR, Money } from "@/finance/money";
import { TaskRow } from "@/tasks/task-row";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { TOUCH, useColors } from "@/ui/theme";

const { kinds } = messages.agenda;

interface AgendaRowProps {
  item: AgendaItem;
  today: IsoDate;
  accounts: Account[];
  disabled: boolean;
  onToggleTask: (task: Task, done: boolean) => void;
}

export function AgendaRow({
  item,
  today,
  accounts,
  disabled,
  onToggleTask,
}: AgendaRowProps) {
  switch (item.kind) {
    case "task":
      return (
        <TaskRow
          kind={kinds.task}
          task={item.task}
          today={today}
          disabled={disabled}
          onToggle={(done) => onToggleTask(item.task, done)}
        />
      );
    case "event":
      return (
        <Row icon="calendar-outline">
          <Text weight="medium">{item.event.title}</Text>
          <Text size="small" color="subtle">
            {`${kinds.event} \u00b7 ${formatTime(item.occurrence)}`}
          </Text>
        </Row>
      );
    case "payment": {
      const { planned, date } = item;
      return (
        <Row icon="cash-outline">
          <Text weight="medium">{planned.title}</Text>
          <Money
            amount={planned.amount}
            currency={currencyOf(accounts, planned.accountId)}
            weight="bold"
            color={AMOUNT_COLOR[planned.type]}
          />
          <Text size="small" color="subtle">
            {[
              kinds.payment,
              messages.transactions.types[planned.type],
              planned.recurrence && formatRecurrence(planned.recurrence),
            ]
              .filter(Boolean)
              .join(" \u00b7 ")}
          </Text>
          {/* Due dates are settled in order, so only the next one can be. */}
          {date === planned.nextOn && (
            <View style={{ alignSelf: "flex-start", marginTop: 8 }}>
              <Button
                label={messages.planned.record}
                accessibilityLabel={`${messages.planned.record}: ${planned.title}`}
                onPress={() =>
                  router.push({
                    pathname: "/record/[id]",
                    params: { id: planned.id },
                  })
                }
              />
            </View>
          )}
        </Row>
      );
    }
  }
}

interface RowProps extends PropsWithChildren {
  icon: ComponentProps<typeof Ionicons>["name"];
}

/** The icon stands where a task has its checkbox. */
function Row({ icon, children }: RowProps) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: "row",
        paddingVertical: 8,
        paddingStart: 4,
        paddingEnd: 16,
      }}
    >
      <View
        style={{
          width: TOUCH,
          height: TOUCH,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={24} color={colors.subtle} />
      </View>
      <View style={{ flex: 1, minHeight: TOUCH, justifyContent: "center" }}>
        {children}
      </View>
    </View>
  );
}
