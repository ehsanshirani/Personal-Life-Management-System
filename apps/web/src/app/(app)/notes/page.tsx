import type { Metadata } from "next";
import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import { NoteFilters } from "@/modules/notes/components/note-filters";
import { NoteList } from "@/modules/notes/components/note-list";
import { notesHref, parseNoteFilter } from "@/modules/notes/note-filter";
import { getNotes, getNoteTags } from "@/modules/notes/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { Pagination } from "@/shared/components/pagination";

const t = messages.notes;
const PAGE_SIZE = 20;

export const metadata: Metadata = { title: t.title };

export default function NotesPage(props: PageProps<"/notes">) {
  return (
    <PageFrame title={t.title}>
      <Notes searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Notes({
  searchParams,
}: Pick<PageProps<"/notes">, "searchParams">) {
  const filter = parseNoteFilter(await searchParams);
  const { search, tag, page } = filter;
  const [{ items, total }, tags] = await Promise.all([
    getNotes({
      search,
      tag,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
    getNoteTags(),
  ]);
  const hasNone = total === 0 && !search && !tag;

  return (
    <div className="flex flex-col gap-6">
      {!hasNone && (
        <>
          <NoteFilters filter={filter} tags={tags} />
          <p role="status" className="text-sm text-subtle">
            {toPersianDigits(total)} {t.count}
          </p>
        </>
      )}
      <NoteList notes={items} hasNone={hasNone} />
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        href={(target) => notesHref({ ...filter, page: target })}
      />
    </div>
  );
}
