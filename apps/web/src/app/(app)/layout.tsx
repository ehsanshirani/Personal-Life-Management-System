import type { ReactNode } from "react";
import Link from "next/link";
import messages from "@plms/shared/messages";
import { LogoutButton } from "@/modules/auth/logout-button";
import { PushStart } from "@/modules/push/push-start";
import { ReminderBadge } from "@/modules/reminders/components/reminder-badge";
import { NavLinks } from "@/shared/components/nav-links";
import { quietButton } from "@/shared/components/styles";

const LINKS = [
  { href: "/", label: messages.nav.dashboard },
  { href: "/finance", label: messages.nav.finance },
  { href: "/tasks", label: messages.nav.tasks },
  { href: "/calendar", label: messages.nav.calendar },
  {
    href: "/reminders",
    label: messages.nav.reminders,
    badge: <ReminderBadge />,
  },
  { href: "/notes", label: messages.nav.notes },
  { href: "/insights", label: messages.nav.insights },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-10 focus:rounded-lg focus:bg-surface focus:p-3"
      >
        {messages.app.skipToContent}
      </a>
      <header className="border-b border-border bg-surface">
        {/* On a phone all links flow together, so that they need two rows. */}
        <div className="mx-auto flex max-w-5xl flex-wrap items-center px-2 py-2 sm:gap-x-6 sm:gap-y-1 sm:px-4">
          <p className="font-bold max-sm:sr-only">{messages.app.name}</p>
          <div className="max-sm:contents sm:ms-auto max-sm:[&_nav]:contents max-sm:[&_ul]:contents">
            <NavLinks matchNested label={messages.nav.main} links={LINKS} />
          </div>
          <div className="flex items-center max-sm:contents">
            <Link href="/search" className={quietButton}>
              {messages.nav.search}
            </Link>
            <Link href="/settings" className={quietButton}>
              {messages.nav.settings}
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl px-4 py-8">
        {children}
      </main>
      <PushStart />
    </>
  );
}
