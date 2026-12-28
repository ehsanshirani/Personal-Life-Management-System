import {
  accounts,
  budgets,
  categories,
  events,
  notes,
  plannedTransactions,
  reminders,
  tasks,
  transactions,
} from '../db/schema.js';

/** All tables with personal data, in the order of the file. */
export const exportedTables = {
  accounts,
  categories,
  budgets,
  transactions,
  plannedTransactions,
  tasks,
  events,
  reminders,
  notes,
};
