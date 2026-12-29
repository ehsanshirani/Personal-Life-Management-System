"use client";

import { useRouter } from "next/navigation";
import { accountLabel } from "@plms/shared/finance/accounts";
import messages from "@plms/shared/messages";
import { SelectField } from "@/shared/components/form";
import {
  transactionsHref,
  type TransactionFilter,
} from "../transaction-filter";
import {
  TRANSACTION_TYPES,
  type Account,
  type Category,
  type TransactionType,
} from "@plms/shared/finance/types";

const t = messages.transactions;
const ALL = { value: "" as const, label: messages.common.all };

interface TransactionFiltersProps {
  filter: TransactionFilter;
  accounts: Account[];
  categories: Category[];
}

export function TransactionFilters({
  filter,
  accounts,
  categories,
}: TransactionFiltersProps) {
  const router = useRouter();
  const change = (part: Partial<TransactionFilter>) =>
    router.push(transactionsHref({ ...filter, ...part, page: 1 }));

  return (
    <section
      aria-label={t.filters}
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      <SelectField<TransactionType | "">
        label={t.type}
        value={filter.type ?? ""}
        onChange={(type) => change({ type: type || undefined })}
        options={[
          ALL,
          ...TRANSACTION_TYPES.map((value) => ({
            value,
            label: t.types[value],
          })),
        ]}
      />
      <SelectField
        label={t.account}
        value={filter.accountId ?? ""}
        onChange={(id) => change({ accountId: id || undefined })}
        options={[
          ALL,
          ...accounts.map((account) => ({
            value: account.id,
            label: accountLabel(account),
          })),
        ]}
      />
      <SelectField
        label={t.category}
        value={filter.categoryId ?? ""}
        onChange={(id) => change({ categoryId: id || undefined })}
        options={[
          ALL,
          ...categories.map(({ id, name, kind }) => ({
            value: id,
            label: `${name} (${messages.categories[kind]})`,
          })),
        ]}
      />
    </section>
  );
}
