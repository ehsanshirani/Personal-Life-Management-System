import type { IsoDate } from '../calendar/dates.js';
import { datesBetween, type DateRule } from '../calendar/recurrence.js';
import type { accounts, plannedTransactions } from '../db/schema.js';
import { toSafeAmount } from '../finance/money.js';

type AccountRow = typeof accounts.$inferSelect;
type PlannedRow = typeof plannedTransactions.$inferSelect;
type Currency = AccountRow['currency'];

export type ForecastAccount = Pick<
  AccountRow,
  'id' | 'type' | 'currency' | 'archived'
> & { balance: number };

export type ForecastPlan = DateRule &
  Pick<
    PlannedRow,
    'type' | 'accountId' | 'amount' | 'toAccountId' | 'toAmount'
  > & {
    /** The first due date that is not settled. Null when over. */
    nextOn: IsoDate | null;
  };

interface Range {
  from: IsoDate;
  to: IsoDate;
}

interface Figures {
  income: number;
  expense: number;
  /** From and to debt accounts, which are not money of the user. */
  debtIn: number;
  debtOut: number;
  /** What transfers between two currencies add to this one, or take from it. */
  exchanged: number;
}

interface Change {
  currency: Currency;
  figure: keyof Figures;
  amount: number;
}

export interface MonthForecast extends Range, Figures {
  net: number;
  /** At the end of the month. */
  balance: number;
}

export interface CurrencyForecast {
  currency: Currency;
  /** The current one. */
  balance: number;
  /** Due dates that change this currency. */
  dueCount: number;
  /** Those before the start. They are counted in the first month. */
  overdueCount: number;
  months: MonthForecast[];
}

/** What the plans do to the normal accounts, month by month. */
export function forecast({
  accounts,
  plans,
  from,
  months,
}: {
  accounts: ForecastAccount[];
  plans: ForecastPlan[];
  from: IsoDate;
  months: Range[];
}): CurrencyForecast[] {
  const accountOf = new Map(accounts.map((account) => [account.id, account]));
  const dues = plans.flatMap((plan) => {
    const changes = changesOf(plan, accountOf);
    if (plan.nextOn === null || changes.length === 0) return [];
    return datesBetween(plan, plan.nextOn, months[months.length - 1].to).map(
      (dueOn) => ({
        isOverdue: dueOn < from,
        // Overdue ones are before the end of the first month.
        month: months.findIndex(({ to }) => dueOn <= to),
        changes,
      }),
    );
  });

  // An archived account is over, so what is left in it is not counted on. Its
  // plans still are: a rent does not end with the account that paid it.
  const open = accounts.filter(
    ({ type, archived }) => type !== 'debt' && !archived,
  );
  const currencies = new Set([
    ...open.map(({ currency }) => currency),
    ...dues.flatMap(({ changes }) => changes.map(({ currency }) => currency)),
  ]);

  return [...currencies]
    .sort((a, b) => a.localeCompare(b))
    .map((currency) => {
      const balance = toSafeAmount(
        open
          .filter((account) => account.currency === currency)
          .reduce((sum, account) => sum + account.balance, 0),
      );
      const own = dues.flatMap(({ changes, ...due }) =>
        changes
          .filter((change) => change.currency === currency)
          .map((change) => ({ ...due, ...change })),
      );

      let running = balance;
      return {
        currency,
        balance,
        dueCount: own.length,
        overdueCount: own.filter(({ isOverdue }) => isOverdue).length,
        months: months.map((range, index) => {
          const figures: Figures = {
            income: 0,
            expense: 0,
            debtIn: 0,
            debtOut: 0,
            exchanged: 0,
          };
          for (const { month, figure, amount } of own) {
            if (month === index) {
              figures[figure] = toSafeAmount(figures[figure] + amount);
            }
          }
          const net = figures.income - figures.expense;
          running = toSafeAmount(
            running +
              net +
              figures.debtIn -
              figures.debtOut +
              figures.exchanged,
          );
          return { ...range, ...figures, net, balance: running };
        }),
      };
    });
}

/** Empty when no money enters or leaves the normal accounts of a currency. */
function changesOf(
  plan: ForecastPlan,
  accountOf: Map<string, ForecastAccount>,
): Change[] {
  const { type, amount, toAmount } = plan;
  const source = accountOf.get(plan.accountId)!;
  if (type !== 'transfer') {
    return source.type === 'debt'
      ? []
      : [{ currency: source.currency, figure: type, amount }];
  }

  const target = accountOf.get(plan.toAccountId!)!;
  if (source.type === 'debt' && target.type === 'debt') return [];
  if (target.type === 'debt') {
    return [{ currency: source.currency, figure: 'debtOut', amount }];
  }
  if (source.type === 'debt') {
    return [{ currency: target.currency, figure: 'debtIn', amount: toAmount! }];
  }
  return source.currency === target.currency
    ? []
    : [
        { currency: source.currency, figure: 'exchanged', amount: -amount },
        { currency: target.currency, figure: 'exchanged', amount: toAmount! },
      ];
}
