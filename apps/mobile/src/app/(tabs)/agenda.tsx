import { toPersianDigits } from "@plms/shared/digits";
import { formatDay } from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { toggleTask, type Task } from "@plms/shared/tasks/types";
import { router } from "expo-router";
import { View } from "react-native";
import { AgendaRow } from "@/agenda/agenda-row";
import { DayOccasions } from "@/agenda/day-occasions";
import { loadAgenda } from "@/agenda/load-agenda";
import { useLoad } from "@/api/use-load";
import { useMutation } from "@/api/use-mutation";
import { Button } from "@/ui/button";
import { Card, EmptyCard, ErrorText } from "@/ui/card";
import { LoadState, Screen } from "@/ui/screen";
import { Text } from "@/ui/text";

const t = messages.agenda;

export default function AgendaScreen() {
  const { data, failed, reload } = useLoad(loadAgenda);
  const { mutate, pending, error } = useMutation();

  async function toggle(task: Task, done: boolean) {
    if (await mutate(toggleTask(task, done))) await reload();
  }

  return (
    <Screen hasTabBar title={t.title} onRefresh={reload}>
      <Button
        variant="primary"
        label={messages.events.new}
        onPress={() => router.push("/new-event")}
      />
      <LoadState
        failed={failed}
        hasData={data !== undefined}
        onRetry={reload}
      />
      <ErrorText>{error}</ErrorText>
      {data?.days.length === 0 && <EmptyCard text={t.empty} />}
      {data?.days.map(({ date, items }) => (
        <View key={date} style={{ gap: 10 }}>
          <View>
            <Text size="large" weight="bold" accessibilityRole="header">
              {formatDay(date, data.date)}
            </Text>
            <DayOccasions day={date} />
          </View>
          <Card>
            {items.map((item) => (
              <AgendaRow
                key={item.key}
                item={item}
                today={data.date}
                accounts={data.accounts}
                disabled={pending}
                onToggleTask={toggle}
              />
            ))}
          </Card>
        </View>
      ))}
      {data !== undefined && data.hiddenTasks > 0 && (
        <Text size="small" color="subtle">
          {toPersianDigits(data.hiddenTasks)} {t.moreTasks}
        </Text>
      )}
    </Screen>
  );
}
