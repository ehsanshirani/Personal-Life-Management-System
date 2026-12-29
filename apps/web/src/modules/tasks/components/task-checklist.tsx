import messages from "@plms/shared/messages";
import type { Task } from "@plms/shared/tasks/types";

interface TaskChecklistProps {
  task: Task;
  disabled: boolean;
  onTick: (index: number, done: boolean) => void;
}

/** The items of a task in a list, closed until the user asks for them. */
export function TaskChecklist({ task, disabled, onTick }: TaskChecklistProps) {
  if (task.checklist.length === 0) return null;
  return (
    <details>
      <summary
        aria-label={`${messages.tasks.steps}: ${task.title}`}
        className="w-fit cursor-pointer py-3 text-sm font-medium text-subtle hover:text-foreground"
      >
        {messages.tasks.steps}
      </summary>
      <ul>
        {task.checklist.map((item, index) => (
          <li key={index}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                disabled={disabled}
                onChange={(event) => onTick(index, event.target.checked)}
                className="size-5 shrink-0 cursor-pointer accent-primary"
              />
              <span
                className={`min-w-0 wrap-anywhere ${item.done ? "text-subtle line-through" : ""}`}
              >
                {item.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
