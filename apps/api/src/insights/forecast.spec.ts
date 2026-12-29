import {
  forecast,
  type ForecastAccount,
  type ForecastPlan,
} from './forecast.js';

const FROM = '2026-12-29';
// Dey, Bahman, and Esfand 1405.
const MONTHS = [
  { from: '2026-12-22', to: '2027-01-20' },
  { from: '2027-01-21', to: '2027-02-19' },
  { from: '2027-02-20', to: '2027-03-20' },
];

const account = (
  id: string,
  change: Partial<ForecastAccount> = {},
): ForecastAccount => ({
  id,
  type: 'bank',
  currency: 'IRR',
  archived: false,
  balance: 0,
  ...change,
});
const ACCOUNTS = [
  account('main', { balance: 1000 }),
  account('cash', { type: 'cash', balance: 200 }),
  account('dollar', { currency: 'USD', balance: 50 }),
  account('loan', { type: 'debt', balance: -900 }),
  account('friend', { type: 'debt', currency: 'USD', balance: 30 }),
  account('old', { archived: true, balance: 7000 }),
];

const plan = (change: Partial<ForecastPlan> = {}): ForecastPlan => {
  const startOn = change.startOn ?? '2027-01-05';
  return {
    type: 'expense',
    accountId: 'main',
    amount: 100,
    toAccountId: null,
    toAmount: null,
    startOn,
    nextOn: startOn,
    recurrence: null,
    ...change,
  };
};
const transfer = (from: string, to: string, amount: number, toAmount: number) =>
  plan({
    type: 'transfer',
    accountId: from,
    toAccountId: to,
    amount,
    toAmount,
  });
const monthly = {
  frequency: 'monthly',
  interval: 1,
  calendar: 'jalali',
  until: null,
} as const;

const run = (plans: ForecastPlan[], accounts = ACCOUNTS) =>
  forecast({ accounts, plans, from: FROM, months: MONTHS });
const inCurrency = (currency: string, plans: ForecastPlan[]) =>
  run(plans).find((item) => item.currency === currency)!;
const balances = (currency: string, plans: ForecastPlan[]) =>
  inCurrency(currency, plans).months.map(({ balance }) => balance);

describe('forecast', () => {
  it('keeps the balance without plans, and is empty without accounts', () => {
    expect(run([])).toMatchObject([
      { currency: 'IRR', balance: 1200, dueCount: 0 },
      { currency: 'USD', balance: 50, dueCount: 0 },
    ]);
    expect(balances('IRR', [])).toEqual([1200, 1200, 1200]);
    expect(run([], [])).toEqual([]);
  });

  it('adds up the open due dates of each month', () => {
    const result = inCurrency('IRR', [
      plan({
        startOn: '2026-12-26',
        nextOn: '2027-01-25',
        recurrence: monthly,
      }),
      plan({ type: 'income', amount: 700, startOn: '2027-01-20' }),
      plan({ type: 'income', amount: 9, startOn: '2027-03-21' }),
    ]);
    expect(result).toMatchObject({
      dueCount: 3,
      overdueCount: 0,
      months: [
        { ...MONTHS[0], income: 700, expense: 0, net: 700, balance: 1900 },
        { ...MONTHS[1], income: 0, expense: 100, net: -100, balance: 1800 },
        { ...MONTHS[2], expense: 100, balance: 1700 },
      ],
    });
  });

  it('counts overdue due dates in the first month', () => {
    const result = inCurrency('IRR', [
      plan({ startOn: '2026-10-27', recurrence: monthly }), // 5 Aban.
      plan({ startOn: FROM, amount: 1 }),
    ]);
    // Aban, Azar, and Dey are overdue. Today is not.
    expect(result).toMatchObject({ dueCount: 6, overdueCount: 3 });
    expect(result.months.map(({ expense }) => expense)).toEqual([
      301, 100, 100,
    ]);
  });

  it('leaves out plans that are over', () => {
    expect(inCurrency('IRR', [plan({ nextOn: null })]).dueCount).toBe(0);
  });

  it('leaves out transfers between normal accounts of one currency', () => {
    expect(
      inCurrency('IRR', [transfer('main', 'cash', 100, 100)]),
    ).toMatchObject({ dueCount: 0, months: [{ balance: 1200 }, {}, {}] });
  });

  it('shows transfers with a debt account apart from income and expense', () => {
    const [month] = inCurrency('IRR', [
      transfer('main', 'loan', 300, 300),
      transfer('loan', 'cash', 40, 40),
    ]).months;
    expect(month).toMatchObject({
      income: 0,
      expense: 0,
      net: 0,
      debtIn: 40,
      debtOut: 300,
      balance: 940,
    });
  });

  it('leaves out what only debt accounts take part in', () => {
    const plans = [
      transfer('loan', 'friend', 100, 1),
      plan({ accountId: 'loan' }),
    ];
    expect(run(plans).map(({ dueCount }) => dueCount)).toEqual([0, 0]);
  });

  it('uses the amount of each side between two currencies', () => {
    const plans = [
      transfer('main', 'dollar', 500, 10),
      transfer('friend', 'main', 3, 150),
    ];
    expect(inCurrency('IRR', plans).months[0]).toMatchObject({
      exchanged: -500,
      debtIn: 150,
      net: 0,
      balance: 850,
    });
    expect(inCurrency('USD', plans)).toMatchObject({
      dueCount: 1,
      months: [{ exchanged: 10, debtIn: 0, balance: 60 }, {}, {}],
    });
  });

  it('counts the plans of an archived account, but not its balance', () => {
    expect(balances('IRR', [plan({ accountId: 'old' })])).toEqual([
      1100, 1100, 1100,
    ]);
  });

  it('has the currency of a plan also without an open account', () => {
    const closed = account('euro', { currency: 'EUR', archived: true });
    expect(run([plan({ accountId: 'euro' })], [closed])).toMatchObject([
      { currency: 'EUR', balance: 0, months: [{ balance: -100 }, {}, {}] },
    ]);
  });
});
