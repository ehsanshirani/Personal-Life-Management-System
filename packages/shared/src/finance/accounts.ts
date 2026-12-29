import messages from "../messages/fa.json";
import type { Account } from "./types";

export const isDebt = ({ type }: Pick<Account, "type">) => type === "debt";

/** Where the user keeps money now: neither debts nor what is archived. */
export const ownAccounts = (accounts: Account[]) =>
  accounts.filter((account) => !account.archived && !isDebt(account));

/** Says so when it is a debt, because its name alone is only a person. */
export const accountLabel = (account: Account) =>
  isDebt(account)
    ? `${messages.accounts.types.debt}: ${account.name}`
    : account.name;

/** For a list to choose from. Debts come last. */
export function accountOptions(accounts: Account[]) {
  const normal = accounts.filter((account) => !isDebt(account));
  return [...normal, ...accounts.filter(isDebt)].map((account) => ({
    value: account.id,
    label: `${accountLabel(account)} (${messages.currency[account.currency]})`,
  }));
}
