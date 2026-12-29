import type { Metadata } from "next";
import { Suspense } from "react";
import messages from "@plms/shared/messages";
import { SearchForm } from "@/modules/search/components/search-form";
import { SearchResults } from "@/modules/search/components/search-results";
import { getSearchResults } from "@/modules/search/queries";
import {
  parseSearchQuery,
  searchHref,
  type SearchQuery,
} from "@/modules/search/search-query";
import { PageFrame } from "@/shared/components/page-frame";
import { card } from "@/shared/components/styles";

const t = messages.search;
/** For each kind, together with the others and alone. */
const FEW = 5;
const MANY = 20;

export const metadata: Metadata = { title: messages.nav.search };

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <PageFrame title={messages.nav.search}>
      <Search searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Search({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const query = parseSearchQuery(await searchParams);
  return (
    <div className="flex flex-col gap-6">
      <SearchForm query={query.q} />
      {query.q ? (
        // The key shows at once that a new search has started.
        <Suspense
          key={searchHref(query)}
          fallback={
            <p role="status" className="text-sm text-subtle">
              {messages.common.loading}
            </p>
          }
        >
          <Results query={query} />
        </Suspense>
      ) : (
        <p className={`${card} p-8 text-center text-subtle`}>{t.start}</p>
      )}
    </div>
  );
}

async function Results({ query }: { query: SearchQuery }) {
  const results = await getSearchResults({
    q: query.q,
    limit: query.kind ? MANY : FEW,
  });
  return <SearchResults results={results} query={query} />;
}
