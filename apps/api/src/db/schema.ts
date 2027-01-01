import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp('created_at', { withTimezone: true })
  .notNull()
  .defaultNow();
const updatedAt = timestamp('updated_at', { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

/** Owner of all personal data. Without an email and a password nobody can sign in. */
export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** In lower case. */
    email: text().unique(),
    passwordHash: text('password_hash'),
    createdAt,
  },
  (table) => [
    check(
      'users_sign_in_is_complete',
      sql`num_nulls(${table.email}, ${table.passwordHash}) in (0, 2)`,
    ),
    check(
      'users_email_is_lower_case',
      sql`${table.email} = lower(${table.email})`,
    ),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 of the token, so that reading this table does not let anyone in. */
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt,
  },
  (table) => [index().on(table.userId)],
);

const ownerId = uuid('owner_id')
  .notNull()
  .references(() => users.id);

export const currency = pgEnum('currency', ['IRR', 'USD', 'EUR']);
/**
 * A debt account holds what a person or lender and the user owe each other:
 * positive when they owe the user, negative when the user owes them.
 */
export const accountType = pgEnum('account_type', [
  'bank',
  'cash',
  'wallet',
  'debt',
]);
export const categoryKind = pgEnum('category_kind', ['income', 'expense']);
export const transactionType = pgEnum('transaction_type', [
  'income',
  'expense',
  'transfer',
]);

export const recurrenceFrequency = pgEnum('recurrence_frequency', [
  'daily',
  'weekly',
  'monthly',
  'yearly',
]);
export const calendarSystem = pgEnum('calendar_system', [
  'jalali',
  'gregorian',
]);

/** Together a rule, or all empty for something that happens once. */
const recurrenceColumns = {
  frequency: recurrenceFrequency(),
  interval: integer(),
  /** Decides what "the same day next month" means. */
  calendar: calendarSystem(),
  /** The last date of the rule. */
  until: date({ mode: 'string' }),
};

/** Money is an integer in the currency's smallest stored unit: rial for IRR, cent for USD and EUR. */
export const accounts = pgTable(
  'accounts',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    name: text().notNull(),
    type: accountType().notNull(),
    currency: currency().notNull(),
    openingBalance: bigint('opening_balance', { mode: 'number' })
      .notNull()
      .default(0),
    archived: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (table) => [unique().on(table.ownerId, table.id)],
);

export const categories = pgTable(
  'categories',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    name: text().notNull(),
    kind: categoryKind().notNull(),
    archived: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (table) => [
    unique().on(table.ownerId, table.id),
    unique().on(table.ownerId, table.kind, table.name),
  ],
);

/**
 * An income, expense, or transfer that is expected once or repeatedly. It
 * changes no balance until the user records it as a transaction. A repeated
 * one is a single row: the rule, not its results.
 */
export const plannedTransactions = pgTable(
  'planned_transactions',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    title: text().notNull(),
    type: transactionType().notNull(),
    accountId: uuid('account_id').notNull(),
    amount: bigint({ mode: 'number' }).notNull(),
    toAccountId: uuid('to_account_id'),
    toAmount: bigint('to_amount', { mode: 'number' }),
    categoryId: uuid('category_id'),
    /** The first due date. */
    startOn: date('start_on', { mode: 'string' }).notNull(),
    ...recurrenceColumns,
    /** Every due date up to this one was recorded or skipped. */
    settledThrough: date('settled_through', { mode: 'string' }),
    createdAt,
    updatedAt,
  },
  (table) => [
    foreignKey({
      name: 'planned_transactions_account_fk',
      columns: [table.ownerId, table.accountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'planned_transactions_to_account_fk',
      columns: [table.ownerId, table.toAccountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'planned_transactions_category_fk',
      columns: [table.ownerId, table.categoryId],
      foreignColumns: [categories.ownerId, categories.id],
    }),
    check(
      'planned_transactions_amounts_positive',
      sql`${table.amount} > 0 and (${table.toAmount} is null or ${table.toAmount} > 0)`,
    ),
    check(
      'planned_transactions_transfer_shape',
      sql`case when ${table.type} = 'transfer'
        then ${table.toAccountId} is not null
          and ${table.toAmount} is not null
          and ${table.toAccountId} <> ${table.accountId}
          and ${table.categoryId} is null
        else ${table.toAccountId} is null and ${table.toAmount} is null
      end`,
    ),
    check(
      'planned_transactions_recurrence_is_complete',
      sql`num_nulls(${table.frequency}, ${table.interval}, ${table.calendar}) in (0, 3) and (${table.until} is null or ${table.frequency} is not null)`,
    ),
    check(
      'planned_transactions_recurrence_is_valid',
      sql`${table.interval} > 0 and ${table.until} >= ${table.startOn}`,
    ),
    index().on(table.ownerId),
    index().on(table.accountId),
    index().on(table.toAccountId),
    index().on(table.categoryId),
  ],
);

/** A transfer is one row with two account sides, so it can never be half recorded. */
export const transactions = pgTable(
  'transactions',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    type: transactionType().notNull(),
    accountId: uuid('account_id').notNull(),
    amount: bigint({ mode: 'number' }).notNull(),
    toAccountId: uuid('to_account_id'),
    toAmount: bigint('to_amount', { mode: 'number' }),
    categoryId: uuid('category_id'),
    occurredOn: date('occurred_on', { mode: 'string' }).notNull(),
    description: text().notNull().default(''),
    /** The planned transaction and the due date that this one settled. */
    plannedId: uuid('planned_id').references(() => plannedTransactions.id, {
      onDelete: 'set null',
    }),
    plannedDueOn: date('planned_due_on', { mode: 'string' }),
    createdAt,
    updatedAt,
  },
  (table) => [
    foreignKey({
      name: 'transactions_account_fk',
      columns: [table.ownerId, table.accountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'transactions_to_account_fk',
      columns: [table.ownerId, table.toAccountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'transactions_category_fk',
      columns: [table.ownerId, table.categoryId],
      foreignColumns: [categories.ownerId, categories.id],
    }),
    check(
      'transactions_amounts_positive',
      sql`${table.amount} > 0 and (${table.toAmount} is null or ${table.toAmount} > 0)`,
    ),
    check(
      'transactions_transfer_shape',
      sql`case when ${table.type} = 'transfer'
        then ${table.toAccountId} is not null
          and ${table.toAmount} is not null
          and ${table.toAccountId} <> ${table.accountId}
          and ${table.categoryId} is null
        else ${table.toAccountId} is null and ${table.toAmount} is null
      end`,
    ),
    index().on(table.ownerId, table.occurredOn),
    index().on(table.accountId),
    index().on(table.toAccountId),
    index().on(table.categoryId),
    index().on(table.plannedId),
  ],
);

/**
 * A monthly limit for the expenses of one category, or of all of them. A row
 * holds from its date until the next row of the same category and currency,
 * so a new limit does not change the months before it.
 */
export const budgets = pgTable(
  'budgets',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    /** Null for the expenses of all categories together. */
    categoryId: uuid('category_id'),
    currency: currency().notNull(),
    /** The first day of the first month with this limit. */
    startsOn: date('starts_on', { mode: 'string' }).notNull(),
    /** Null when the budget ends here. */
    amount: bigint({ mode: 'number' }),
    createdAt,
    updatedAt,
  },
  (table) => [
    foreignKey({
      name: 'budgets_category_fk',
      columns: [table.ownerId, table.categoryId],
      foreignColumns: [categories.ownerId, categories.id],
    }).onDelete('cascade'),
    check('budgets_amount_positive', sql`${table.amount} > 0`),
    unique('budgets_one_limit_per_date')
      .on(table.ownerId, table.categoryId, table.currency, table.startsOn)
      .nullsNotDistinct(),
    index().on(table.categoryId),
  ],
);

export const taskStatus = pgEnum('task_status', [
  'todo',
  'in_progress',
  'done',
  'canceled',
]);
/** Declared from low to high, because PostgreSQL sorts an enum in this order. */
export const taskPriority = pgEnum('task_priority', ['low', 'normal', 'high']);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    title: text().notNull(),
    description: text().notNull().default(''),
    status: taskStatus().notNull().default('todo'),
    priority: taskPriority().notNull().default('normal'),
    startOn: date('start_on', { mode: 'string' }),
    dueOn: date('due_on', { mode: 'string' }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    tags: text()
      .array()
      .notNull()
      .default(sql`'{}'`),
    /** Small steps in the order of the user. Always read and saved as a whole. */
    checklist: jsonb()
      .$type<{ text: string; done: boolean }[]>()
      .notNull()
      .default([]),
    /** Only an open task repeats: finishing it passes the rule on to the next one. */
    ...recurrenceColumns,
    /**
     * The date that the rule counts from. A monthly task on the 31st comes
     * back to the 31st, although the due date was the 30th in between.
     */
    ruleStartOn: date('rule_start_on', { mode: 'string' }),
    createdAt,
    updatedAt,
  },
  (table) => [
    check('tasks_dates_ordered', sql`${table.startOn} <= ${table.dueOn}`),
    check(
      'tasks_recurrence_is_complete',
      sql`num_nulls(${table.frequency}, ${table.interval}, ${table.calendar}) in (0, 3) and (${table.until} is null or ${table.frequency} is not null)`,
    ),
    check(
      'tasks_recurrence_is_valid',
      sql`${table.interval} > 0 and ${table.until} >= ${table.dueOn} and (${table.frequency} is null or ${table.dueOn} is not null)`,
    ),
    check(
      'tasks_rule_start_matches_recurrence',
      sql`(${table.frequency} is null) = (${table.ruleStartOn} is null) and ${table.ruleStartOn} <= ${table.dueOn}`,
    ),
    check(
      'tasks_completed_at_matches_status',
      sql`(${table.status} = 'done') = (${table.completedAt} is not null)`,
    ),
    index().on(table.ownerId, table.status, table.dueOn),
  ],
);

/**
 * Dates and times are what the clock shows in the event's time zone, so a
 * change of the zone's rules never moves an event. All-day events have no
 * time and no zone. A recurring event is one row: the rule, not its results.
 */
export const events = pgTable(
  'events',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    title: text().notNull(),
    description: text().notNull().default(''),
    startOn: date('start_on', { mode: 'string' }).notNull(),
    endOn: date('end_on', { mode: 'string' }).notNull(),
    startTime: time('start_time'),
    endTime: time('end_time'),
    timeZone: text('time_zone'),
    ...recurrenceColumns,
    createdAt,
    updatedAt,
  },
  (table) => [
    check(
      'events_time_is_complete',
      sql`num_nulls(${table.startTime}, ${table.endTime}, ${table.timeZone}) in (0, 3)`,
    ),
    check(
      'events_end_not_before_start',
      sql`${table.endOn} > ${table.startOn} or (${table.endOn} = ${table.startOn} and (${table.startTime} is null or ${table.endTime} >= ${table.startTime}))`,
    ),
    check(
      'events_recurrence_is_complete',
      sql`num_nulls(${table.frequency}, ${table.interval}, ${table.calendar}) in (0, 3) and (${table.until} is null or ${table.frequency} is not null)`,
    ),
    check(
      'events_recurrence_is_valid',
      sql`${table.interval} > 0 and ${table.until} >= ${table.startOn}`,
    ),
    index().on(table.ownerId, table.startOn),
  ],
);

/**
 * Times are computed from the source, never stored. A recurring event keeps
 * one row per reminder.
 */
export const reminders = pgTable(
  'reminders',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    eventId: uuid('event_id').references(() => events.id, {
      onDelete: 'cascade',
    }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'cascade' }),
    plannedId: uuid('planned_id').references(() => plannedTransactions.id, {
      onDelete: 'cascade',
    }),
    /**
     * Minutes before the source starts. Everything without a time starts
     * at 00:00, so -540 is 09:00 on the day and 900 is 09:00 on the day before.
     */
    minutesBefore: integer('minutes_before').notNull(),
    /** The user has seen every reminder up to this moment. */
    dismissedThrough: timestamp('dismissed_through', { withTimezone: true }),
    createdAt,
  },
  (table) => [
    check(
      'reminders_one_source',
      sql`num_nonnulls(${table.eventId}, ${table.taskId}, ${table.plannedId}) = 1`,
    ),
    unique().on(table.eventId, table.minutesBefore),
    unique().on(table.taskId, table.minutesBefore),
    unique().on(table.plannedId, table.minutesBefore),
    index().on(table.ownerId),
  ],
);

export const notes = pgTable(
  'notes',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    /** Can be empty, but not together with the body. */
    title: text().notNull().default(''),
    body: text().notNull().default(''),
    tags: text()
      .array()
      .notNull()
      .default(sql`'{}'`),
    pinned: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (table) => [
    check('notes_not_empty', sql`${table.title} <> '' or ${table.body} <> ''`),
    index().on(table.ownerId, table.updatedAt),
  ],
);

/** The key pair that identifies this server to push services. One row at most. */
export const pushKeys = pgTable(
  'push_keys',
  {
    id: smallint().primaryKey().default(1),
    publicKey: text('public_key').notNull(),
    privateKey: text('private_key').notNull(),
    createdAt,
  },
  (table) => [check('push_keys_one_row', sql`${table.id} = 1`)],
);

/** A browser that gets reminders. It ends together with its session. */
export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid().primaryKey().defaultRandom(),
  sessionHash: text('session_hash')
    .notNull()
    .unique()
    .references(() => sessions.tokenHash, { onDelete: 'cascade' }),
  /** Address at the push service of the browser. */
  endpoint: text().notNull().unique(),
  p256dh: text().notNull(),
  auth: text().notNull(),
  /** Where the user is. Reminders of whole days depend on it. */
  timeZone: text('time_zone').notNull(),
  /** Reminders from before this moment are not sent. */
  createdAt,
});

/** One row for each reminder time and browser, so that nothing is sent twice. */
export const pushDeliveries = pgTable(
  'push_deliveries',
  {
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => pushSubscriptions.id, { onDelete: 'cascade' }),
    reminderId: uuid('reminder_id')
      .notNull()
      .references(() => reminders.id, { onDelete: 'cascade' }),
    remindAt: timestamp('remind_at', { withTimezone: true }).notNull(),
    attempts: integer().notNull().default(0),
    /** Not tried again before this moment. */
    nextAttemptAt: timestamp('next_attempt_at', {
      withTimezone: true,
    }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    /** HTTP status or a short reason of the last failure. */
    lastError: text('last_error'),
  },
  (table) => [
    primaryKey({
      columns: [table.subscriptionId, table.reminderId, table.remindAt],
    }),
    index().on(table.reminderId),
    index().on(table.remindAt),
  ],
);
