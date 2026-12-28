"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import type { NoteTag } from "@plms/shared/notes/types";
import { SelectField, TextField } from "@/shared/components/form";
import { secondaryButton } from "@/shared/components/styles";
import { MAX_SEARCH_LENGTH, notesHref, type NoteFilter } from "../note-filter";

const t = messages.notes;

interface NoteFiltersProps {
  filter: NoteFilter;
  tags: NoteTag[];
}

export function NoteFilters({ filter, tags }: NoteFiltersProps) {
  const router = useRouter();
  const [search, setSearch] = useState(filter.search);
  const [applied, setApplied] = useState(filter.search);
  // The URL changed, for example with the back button.
  if (applied !== filter.search) {
    setApplied(filter.search);
    setSearch(filter.search);
  }

  const show = (tag: string) =>
    router.push(notesHref({ search: search.trim(), tag, page: 1 }));

  function submit(event: FormEvent) {
    event.preventDefault();
    show(filter.tag);
  }

  // The last note of the chosen tag can be gone.
  const isUnused = filter.tag && !tags.some(({ name }) => name === filter.tag);
  const options = isUnused ? [...tags, { name: filter.tag, count: 0 }] : tags;

  return (
    <form
      role="search"
      onSubmit={submit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      <div className="flex items-end gap-2 sm:col-span-2">
        <div className="min-w-0 flex-1">
          <TextField
            label={t.search}
            value={search}
            onChange={setSearch}
            maxLength={MAX_SEARCH_LENGTH}
            autoDir
          />
        </div>
        <button type="submit" className={secondaryButton}>
          {t.search}
        </button>
      </div>
      <SelectField
        label={t.tag}
        value={filter.tag}
        onChange={show}
        options={[
          { value: "", label: t.allTags },
          ...options.map(({ name, count }) => ({
            value: name,
            label: `${name} (${toPersianDigits(count)})`,
          })),
        ]}
      />
    </form>
  );
}
