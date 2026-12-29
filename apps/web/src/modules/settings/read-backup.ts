import messages from "@plms/shared/messages";

/** The names are those of the file that the API exports. */
const KINDS = {
  accounts: messages.nav.accounts,
  categories: messages.nav.categories,
  budgets: messages.budgets.title,
  transactions: messages.nav.transactions,
  plannedTransactions: messages.planned.title,
  tasks: messages.nav.tasks,
  events: messages.settings.restore.events,
  reminders: messages.nav.reminders,
  notes: messages.nav.notes,
};

export interface Backup {
  exportedAt: Date;
  /** Only the kinds that the file has. */
  contents: { label: string; count: number }[];
}

/**
 * What the user sees before the file is sent, or null for another kind of
 * file. The API checks the rest.
 */
export function readBackup(text: string): Backup | null {
  let data: Record<string, unknown> | null;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.version !== 1) return null;

  const exportedAt = new Date(String(data.exportedAt));
  // Also false for an invalid date. The Jalali calendar has no later years.
  if (!(Math.abs(exportedAt.getTime()) < Date.UTC(2200, 0))) return null;

  const contents = Object.entries(KINDS).flatMap(([kind, label]) => {
    const rows = data[kind];
    return Array.isArray(rows) && rows.length > 0
      ? { label, count: rows.length }
      : [];
  });
  return { exportedAt, contents };
}
