"use client";

import Form from "next/form";
import { useId, useState } from "react";
import messages from "@plms/shared/messages";
import { control, primaryButton } from "@/shared/components/styles";
import { MAX_QUERY_LENGTH } from "../search-query";

export function SearchForm({ query }: { query: string }) {
  const id = useId();
  const [value, setValue] = useState(query);
  const [applied, setApplied] = useState(query);
  // The URL changed, for example with the back button.
  if (applied !== query) {
    setApplied(query);
    setValue(query);
  }

  return (
    <Form action="/search" role="search">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {messages.search.label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          name="q"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={MAX_QUERY_LENGTH}
          // An empty field with "auto" would be left-to-right.
          dir={value ? "auto" : undefined}
          autoComplete="off"
          autoFocus={!query}
          className={`${control} min-w-0 flex-1`}
        />
        <button type="submit" className={primaryButton}>
          {messages.nav.search}
        </button>
      </div>
    </Form>
  );
}
