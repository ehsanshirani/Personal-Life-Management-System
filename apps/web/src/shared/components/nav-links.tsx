"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface NavLinksProps {
  label: string;
  links: { href: string; label: string; badge?: ReactNode }[];
  /** Also marks a link as current on the pages below it. */
  matchNested?: boolean;
}

export function NavLinks({ label, links, matchNested }: NavLinksProps) {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href || (matchNested && pathname.startsWith(`${href}/`));

  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap sm:gap-1">
        {links.map(({ href, label, badge }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent(href) ? "page" : undefined}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 sm:px-3 text-sm font-medium text-subtle transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-primary"
            >
              {label}
              {badge}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
