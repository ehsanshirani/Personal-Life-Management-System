import Link from "next/link";
import messages from "@plms/shared/messages";
import { quietButton } from "@/shared/components/styles";
import {
  formatMonth,
  shiftMonth,
  type JalaliMonth,
} from "@plms/shared/calendar/jalali";

interface MonthNavProps {
  month: JalaliMonth;
  href: (month: JalaliMonth) => string;
}

export function MonthNav({ month, href }: MonthNavProps) {
  return (
    <nav
      aria-label={messages.calendar.month}
      className="flex items-center gap-1"
    >
      <Link href={href(shiftMonth(month, -1))} className={quietButton}>
        {messages.calendar.previousMonth}
      </Link>
      <span aria-current="date" className="min-w-28 text-center font-bold">
        {formatMonth(month)}
      </span>
      <Link href={href(shiftMonth(month, 1))} className={quietButton}>
        {messages.calendar.nextMonth}
      </Link>
    </nav>
  );
}
