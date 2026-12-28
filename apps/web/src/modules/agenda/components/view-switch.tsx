import Link from "next/link";
import messages from "@plms/shared/messages";
import { quietButton } from "@/shared/components/styles";

interface ViewSwitchProps {
  current: "month" | "agenda";
  monthHref: string;
  agendaHref: string;
}

export function ViewSwitch({
  current,
  monthHref,
  agendaHref,
}: ViewSwitchProps) {
  const views = [
    { view: "month", href: monthHref, label: messages.calendar.month },
    { view: "agenda", href: agendaHref, label: messages.agenda.title },
  ];
  return (
    <nav aria-label={messages.agenda.viewLabel}>
      <ul className="flex gap-1">
        {views.map(({ view, href, label }) => (
          <li key={view}>
            <Link
              href={href}
              aria-current={view === current ? "page" : undefined}
              className={`${quietButton} aria-[current=page]:bg-muted aria-[current=page]:text-primary`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
