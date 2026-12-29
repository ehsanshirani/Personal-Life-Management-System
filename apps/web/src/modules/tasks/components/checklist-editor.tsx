"use client";

import { useRef } from "react";
import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import {
  MAX_ITEM_LENGTH,
  MAX_ITEMS,
  type ChecklistItem,
} from "@plms/shared/tasks/checklist";
import {
  control,
  quietButton,
  secondaryButton,
} from "@/shared/components/styles";

const t = messages.tasks;

interface ChecklistEditorProps {
  /** Items without text are left out by the form. */
  value: ChecklistItem[];
  onChange: (value: ChecklistItem[]) => void;
}

export function ChecklistEditor({ value, onChange }: ChecklistEditorProps) {
  const ref = useRef<HTMLFieldSetElement>(null);

  /** Moves to the text of an item, or to the add button after the last one. */
  function focus(index: number) {
    // Wait for the changed list to render.
    requestAnimationFrame(() =>
      ref.current
        ?.querySelectorAll<HTMLElement>("[data-focus-step]")
        [index]?.focus(),
    );
  }

  function change(index: number, part: Partial<ChecklistItem>) {
    onChange(
      value.map((item, position) =>
        position === index ? { ...item, ...part } : item,
      ),
    );
  }

  function addAfter(index: number) {
    // An empty item is already waiting for its text.
    if (value[index]?.text.trim() === "") return focus(index);
    if (value.length === MAX_ITEMS) return;
    onChange(value.toSpliced(index + 1, 0, { text: "", done: false }));
    focus(index + 1);
  }

  function remove(index: number) {
    onChange(value.toSpliced(index, 1));
    focus(index);
  }

  return (
    <fieldset ref={ref}>
      <legend className="mb-1.5 text-sm font-medium">{t.checklist}</legend>
      <ul className="flex flex-col gap-2">
        {value.map((item, index) => {
          const name = `${t.step} ${toPersianDigits(index + 1)}`;
          return (
            <li key={index} className="flex items-center">
              <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  aria-label={`${t.markDone} ${item.text || name}`}
                  checked={item.done}
                  onChange={(event) =>
                    change(index, { done: event.target.checked })
                  }
                  className="size-5 cursor-pointer accent-primary"
                />
              </label>
              <input
                type="text"
                data-focus-step
                aria-label={name}
                value={item.text}
                maxLength={MAX_ITEM_LENGTH}
                autoComplete="off"
                enterKeyHint="next"
                onChange={(event) =>
                  change(index, { text: event.target.value })
                }
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  // Enter would send the form.
                  event.preventDefault();
                  addAfter(index);
                }}
                className={`${control} min-w-0`}
              />
              <button
                type="button"
                className={quietButton}
                aria-label={`${messages.common.delete} ${name}`}
                onClick={() => remove(index)}
              >
                {messages.common.delete}
              </button>
            </li>
          );
        })}
      </ul>
      {value.length < MAX_ITEMS && (
        <button
          type="button"
          data-focus-step
          className={`${secondaryButton} mt-2`}
          onClick={() => addAfter(value.length - 1)}
        >
          {t.addStep}
        </button>
      )}
    </fieldset>
  );
}
