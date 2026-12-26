"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import messages from "@/messages/fa.json";

const LINKS = [
  { href: "/finance", label: messages.nav.overview },
  { href: "/finance/transactions", label: messages.nav.transactions },
  { href: "/finance/accounts", label: messages.nav.accounts },
  { href: "/finance/categories", label: messages.nav.categories },
];

export function FinanceNav() {
  const pathname = usePathname();
  return (
    <nav aria-label={messages.nav.label}>
      <ul className="flex flex-wrap gap-1">
        {LINKS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-subtle transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-primary"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
