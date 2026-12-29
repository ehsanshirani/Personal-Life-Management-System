import { toPersianDigits } from "../digits";
import messages from "../messages/fa.json";

export interface ChecklistItem {
  text: string;
  done: boolean;
}

/** The limits of the API. */
export const MAX_ITEMS = 50;
export const MAX_ITEM_LENGTH = 200;

/** Such as "2 of 5". */
export function formatProgress(checklist: ChecklistItem[]): string {
  const done = checklist.filter((item) => item.done).length;
  return `${toPersianDigits(done)} ${messages.tasks.of} ${toPersianDigits(checklist.length)}`;
}

/** The change that ticks one item. The API saves the checklist as a whole. */
export function tickItem(
  task: { id: string; checklist: ChecklistItem[] },
  index: number,
  done: boolean,
) {
  return {
    method: "PATCH" as const,
    path: `/tasks/${task.id}`,
    body: {
      checklist: task.checklist.map((item, position) =>
        position === index ? { ...item, done } : item,
      ),
    },
  };
}

/** Reads a new checklist with one item on each line. */
export function parseChecklist(text: string): ChecklistItem[] {
  return text
    .split("\n")
    .map((line) => ({ text: line.trim(), done: false }))
    .filter((item) => item.text);
}

export function isChecklistValid(checklist: ChecklistItem[]): boolean {
  return (
    checklist.length <= MAX_ITEMS &&
    checklist.every((item) => item.text.length <= MAX_ITEM_LENGTH)
  );
}
