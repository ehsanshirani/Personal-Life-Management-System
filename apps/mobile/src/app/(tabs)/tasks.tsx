import { today } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { tickItem } from "@plms/shared/tasks/checklist";
import {
  DEFAULT_VIEW,
  TASK_VIEWS,
  toggleTask,
  type Task,
  type TaskView,
} from "@plms/shared/tasks/types";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import type { Api, Change } from "@/api/client";
import { loadPages, PAGE_SIZE } from "@/api/load-pages";
import { useLoad } from "@/api/use-load";
import { useMutation } from "@/api/use-mutation";
import { TaskRow } from "@/tasks/task-row";
import { Button } from "@/ui/button";
import { Card, EmptyCard, ErrorText } from "@/ui/card";
import { PickerField } from "@/ui/fields";
import { LoadState, Screen } from "@/ui/screen";
import { Text } from "@/ui/text";

const t = messages.tasks;

export default function TasksScreen() {
  const [view, setView] = useState<TaskView>(DEFAULT_VIEW);
  // The key starts each list from nothing instead of showing the previous one.
  return <TaskList key={view} view={view} onViewChange={setView} />;
}

interface TaskListProps {
  view: TaskView;
  onViewChange: (view: TaskView) => void;
}

function TaskList({ view, onViewChange }: TaskListProps) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const load = useCallback(
    async (api: Api) => {
      const date = today();
      const query = { view, today: date };
      return { date, ...(await loadPages<Task>(api, "/tasks", query, limit)) };
    },
    [view, limit],
  );
  const { data, failed, reload } = useLoad(load);
  const { mutate, pending, error } = useMutation();
  // A tick sends the whole checklist. Until the tasks are loaded again, it
  // would send the old one and undo the tick before it.
  const [outdated, setOutdated] = useState<typeof data>();

  async function send(change: Change) {
    if (!(await mutate(change))) return;
    setOutdated(data);
    await reload();
  }

  return (
    <Screen hasTabBar title={t.title} onRefresh={reload}>
      <View style={{ gap: 16 }}>
        <Button
          variant="primary"
          label={t.new}
          onPress={() => router.push("/new-task")}
        />
        <PickerField
          label={t.viewsLabel}
          value={view}
          onChange={onViewChange}
          options={TASK_VIEWS.map((value) => ({
            value,
            label: t.views[value],
          }))}
        />
      </View>
      <LoadState
        failed={failed}
        hasData={data !== undefined}
        onRetry={reload}
      />
      {data && (
        <View style={{ gap: 10 }}>
          <Text size="small" color="subtle">
            {toPersianDigits(data.total)} {t.count}
          </Text>
          <ErrorText>{error}</ErrorText>
          {data.items.length === 0 ? (
            <EmptyCard text={t.empty[view]} />
          ) : (
            <Card>
              {data.items.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={data.date}
                  disabled={pending || outdated === data}
                  onToggle={(done) => send(toggleTask(task, done))}
                  onTick={(index, done) => send(tickItem(task, index, done))}
                />
              ))}
            </Card>
          )}
          {data.items.length < data.total && (
            <Button
              label={messages.mobile.showMore}
              onPress={() => setLimit(limit + PAGE_SIZE)}
            />
          )}
        </View>
      )}
    </Screen>
  );
}
