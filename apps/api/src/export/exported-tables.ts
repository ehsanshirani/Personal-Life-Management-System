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

/** Raised when a field changes its meaning or goes away, not for a new one. */
export const FILE_VERSION = 1;

/**
 * All tables with personal data, in the order of the file. A table comes after
 * those that it refers to, so that a restore can add them in this order.
 */
export const exportedTables = {
  accounts,
  categories,
  budgets,
  plannedTransactions,
  transactions,
  tasks,
  events,
  reminders,
  notes,
};
