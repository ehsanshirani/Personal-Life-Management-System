import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@plms/shared/messages";
import { today } from "@plms/shared/calendar/jalali";
import { TagFilter } from "@/modules/tasks/components/tag-filter";
import { TaskList } from "@/modules/tasks/components/task-list";
import { getTasks, getTaskTags } from "@/modules/tasks/queries";
import { parseTag, tasksHref } from "@/modules/tasks/href";
import { DEFAULT_VIEW, TASK_VIEWS } from "@plms/shared/tasks/types";
import { PageFrame } from "@/shared/components/page-frame";
import { Pagination } from "@/shared/components/pagination";
import { quietButton } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";
import { parsePage } from "@/shared/parse-page";

const t = messages.tasks;
const PAGE_SIZE = 50;

export const metadata: Metadata = { title: t.title };

export default function TasksPage(props: PageProps<"/tasks">) {
  return (
    <PageFrame title={t.title}>
      <Tasks searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Tasks({
  searchParams,
}: Pick<PageProps<"/tasks">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const view = TASK_VIEWS.find((item) => item === params.view) ?? DEFAULT_VIEW;
  const tag = parseTag(params.tag);
  const page = parsePage(
    typeof params.page === "string" ? params.page : undefined,
  );
  const [{ items, total }, tags] = await Promise.all([
    getTasks({
      view,
      today: date,
      tag,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
    getTaskTags(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label={t.viewsLabel}>
        <ul className="flex flex-wrap gap-1">
          {TASK_VIEWS.map((item) => (
            <li key={item}>
              <Link
                href={tasksHref(item, { tag })}
                aria-current={item === view ? "page" : undefined}
                className={`${quietButton} aria-[current=page]:bg-muted aria-[current=page]:text-primary`}
              >
                {t.views[item]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {(tags.length > 0 || tag) && (
        <div className="sm:max-w-64">
          <TagFilter view={view} tag={tag} tags={tags} />
        </div>
      )}
      <p role="status" className="text-sm text-subtle">
        {toPersianDigits(total)} {t.count}
      </p>
      <TaskList
        tasks={items}
        view={view}
        isFiltered={tag !== ""}
        today={date}
      />
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        href={(target) => tasksHref(view, { tag, page: target })}
      />
    </div>
  );
}
