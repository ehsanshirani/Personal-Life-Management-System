import Link from "next/link";
import { quietButton } from "@/shared/components/styles";
import { AgendaControls } from "./agenda-controls";
import { ViewSwitch, type ViewSwitchProps } from "./view-switch";

interface PeriodLink {
  href: string;
  label: string;
}

interface CalendarHeaderProps extends ViewSwitchProps {
  /** The period that is shown, such as a month. */
  title: string;
  subtitle?: string;
  /** The name of the links to other periods. */
  navLabel: string;
  previous: PeriodLink;
  /** The period with today. */
  current: PeriodLink & { isShown: boolean };
  next: PeriodLink;
  hasAmounts?: boolean;
}

/** The controls that every view of the calendar has, in the same order. */
export function CalendarHeader({
  title,
  subtitle,
  navLabel,
  previous,
  current,
  next,
  hasAmounts = true,
  ...place
}: CalendarHeaderProps) {
  return (
    <div className="flex flex-col gap-2">
      <ViewSwitch {...place} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div>
          <p className="text-lg font-bold">{title}</p>
          {subtitle && <p className="text-sm text-subtle">{subtitle}</p>}
        </div>
        <nav aria-label={navLabel} className="flex items-center gap-1">
          <Link href={previous.href} className={quietButton}>
            {previous.label}
          </Link>
          <Link
            href={current.href}
            aria-current={current.isShown ? "true" : undefined}
            className={`${quietButton} aria-[current=true]:bg-muted aria-[current=true]:text-primary`}
          >
            {current.label}
          </Link>
          <Link href={next.href} className={quietButton}>
            {next.label}
          </Link>
        </nav>
      </div>
      <AgendaControls kinds={place.kinds} hasAmounts={hasAmounts} />
    </div>
  );
}
