import { card } from "@/shared/components/styles";
import type { Account } from "@plms/shared/finance/types";
import { Money } from "./money";

export function AccountBalances({ accounts }: { accounts: Account[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {accounts.map((account) => (
        <li key={account.id} className={`${card} p-4`}>
          <p className="mb-1 text-sm text-subtle wrap-anywhere">
            {account.name}
          </p>
          <Money
            amount={account.balance}
            currency={account.currency}
            className="text-lg font-bold"
          />
        </li>
      ))}
    </ul>
  );
}
