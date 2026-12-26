import messages from "@/messages/fa.json";
import { FinanceNav } from "./finance-nav";

export default function FinanceLayout({ children }: LayoutProps<"/finance">) {
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-10 focus:rounded-lg focus:bg-surface focus:p-3"
      >
        {messages.app.skipToContent}
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2">
          <p className="font-bold">{messages.app.name}</p>
          <FinanceNav />
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl px-4 py-8">
        {children}
      </main>
    </>
  );
}
