import { io } from "next/cache";
import { fromIsoDate, monthRange, today } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { card, secondaryButton } from "@/shared/components/styles";

const t = messages.settings.data;

/** Plain links: the browser saves the answer of the API as a file. */
export async function DataExport() {
  await io(); // "Today" must be read for each request.
  const { year } = fromIsoDate(today());
  const { from } = monthRange({ year, month: 1 });
  const { to } = monthRange({ year, month: 12 });

  return (
    <ul className={`${card} divide-y divide-border`}>
      <li className="p-4">
        <h3 className="font-bold">{t.all}</h3>
        <p className="mb-3 mt-1 text-sm text-subtle">{t.allHint}</p>
        <a href="/api/export/data.json" download className={secondaryButton}>
          {t.downloadAll}
        </a>
      </li>
      <li className="p-4">
        <h3 className="font-bold">{t.transactions}</h3>
        <p className="mb-3 mt-1 text-sm text-subtle">{t.transactionsHint}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/export/transactions.csv"
            download
            className={secondaryButton}
          >
            {t.downloadTransactions}
          </a>
          <a
            href={`/api/export/transactions.csv?from=${from}&to=${to}`}
            download
            className={secondaryButton}
          >
            {t.downloadYear} {toPersianDigits(year)}
          </a>
        </div>
      </li>
    </ul>
  );
}
