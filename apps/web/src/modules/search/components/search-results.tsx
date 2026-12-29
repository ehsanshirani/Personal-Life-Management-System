import Link from "next/link";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import {
  SEARCH_KINDS,
  type SearchKind,
  type SearchResults as Results,
} from "@plms/shared/search/types";
import { notesHref } from "@/modules/notes/note-filter";
import { card, quietButton } from "@/shared/components/styles";
import { resultRows, type ResultRow } from "../result-rows";
import { searchHref, type SearchQuery } from "../search-query";
import { ResultAmount } from "./result-amount";

const t = messages.search;

const TITLES: Record<SearchKind, string> = {
  transactions: messages.transactions.title,
  planned: messages.planned.title,
  tasks: messages.tasks.title,
  events: t.events,
  notes: messages.notes.title,
  accounts: messages.accounts.title,
  categories: messages.categories.title,
};

interface SearchResultsProps {
  results: Results;
  query: SearchQuery;
}

export function SearchResults({ results, query }: SearchResultsProps) {
  const { q, kind } = query;
  const rows = resultRows(results);
  const groups = (kind ? [kind] : SEARCH_KINDS)
    .map((item) => ({
      kind: item,
      rows: rows[item],
      total: results[item].total,
    }))
    .filter(({ total }) => total > 0);
  const total = groups.reduce((sum, group) => sum + group.total, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-subtle">
          {total > 0 ? `${toPersianDigits(total)} ${t.count}` : t.empty}
        </p>
        {kind && (
          <Link href={searchHref({ q, kind: null })} className={quietButton}>
            {t.allKinds}
          </Link>
        )}
      </div>
      {groups.map((group) => (
        <section key={group.kind} aria-labelledby={group.kind}>
          <h2 id={group.kind} className="mb-3 text-lg font-bold">
            {TITLES[group.kind]}{" "}
            <span className="text-sm font-normal text-subtle">
              ({toPersianDigits(group.total)})
            </span>
          </h2>
          <ul className={`${card} divide-y divide-border`}>
            {group.rows.map((row) => (
              <Result key={row.id} row={row} />
            ))}
          </ul>
          {group.total > group.rows.length &&
            (kind ? (
              <p className="mt-2 text-sm text-subtle">{t.limited}</p>
            ) : (
              <Link
                href={moreHref(q, group.kind)}
                aria-label={`${t.more}: ${TITLES[group.kind]}`}
                className={`${quietButton} mt-1`}
              >
                {t.more}
              </Link>
            ))}
        </section>
      ))}
    </div>
  );
}

/** Only the notes have a list that is filtered by text. */
const moreHref = (q: string, kind: SearchKind) =>
  kind === "notes"
    ? notesHref({ search: q, tag: "", page: 1 })
    : searchHref({ q, kind });

/** The whole row is the link, so it is easy to touch. */
function Result({ row }: { row: ResultRow }) {
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        {/* The clamp is inside the link, or it would cut off the focus outline. */}
        <Link
          href={row.href}
          className="block font-medium after:absolute after:inset-0 hover:underline"
        >
          <span className="line-clamp-2 wrap-anywhere">{row.title}</span>
        </Link>
        <p className="text-sm text-subtle wrap-anywhere">
          {row.details.join(" · ")}
        </p>
      </div>
      {row.money && <ResultAmount money={row.money} />}
    </li>
  );
}
