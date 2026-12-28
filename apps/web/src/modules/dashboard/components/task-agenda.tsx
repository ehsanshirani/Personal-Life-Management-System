"use client";

import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { TaskItem } from "@/modules/tasks/components/task-item";
import { toggleTask, type Task } from "@plms/shared/tasks/types";
import { FormError } from "@/shared/components/dialog";
import { card } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";

interface TaskAgendaProps {
  tasks: Task[];
  today: IsoDate;
}

export function TaskAgenda({ tasks, today }: TaskAgendaProps) {
  const { mutate, pending, error } = useMutation();

  return (
    <>
      {tasks.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>
          {messages.dashboard.emptyTasks}
        </p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              today={today}
              disabled={pending}
              onToggle={(done) => mutate(toggleTask(task, done))}
            />
          ))}
        </ul>
      )}
      <FormError message={error} />
    </>
  );
}
