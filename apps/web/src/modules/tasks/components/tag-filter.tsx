"use client";

import { useRouter } from "next/navigation";
import messages from "@plms/shared/messages";
import type { TaskTag, TaskView } from "@plms/shared/tasks/types";
import { SelectField } from "@/shared/components/form";
import { tasksHref } from "../href";

const t = messages.notes;

interface TagFilterProps {
  view: TaskView;
  /** Empty for every task. */
  tag: string;
  tags: TaskTag[];
}

export function TagFilter({ view, tag, tags }: TagFilterProps) {
  const router = useRouter();
  // The chosen tag can be one that only closed tasks have.
  const names = [...new Set([...tags.map((item) => item.tag), tag])];

  return (
    <SelectField
      label={t.tag}
      value={tag}
      onChange={(tag) => router.push(tasksHref(view, { tag }))}
      options={[
        { value: "", label: t.allTags },
        ...names.filter(Boolean).map((value) => ({ value, label: value })),
      ]}
    />
  );
}
