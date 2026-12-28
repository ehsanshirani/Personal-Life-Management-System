"use client";

import Link from "next/link";
import { useState } from "react";
import messages from "@plms/shared/messages";
import { formatDate, type IsoDate } from "@plms/shared/calendar/jalali";
import { DeleteDialog } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import type {
  Account,
  Category,
  Transaction,
} from "@plms/shared/finance/types";
import { Money } from "./money";
import { TransactionForm } from "./transaction-form";

const t = messages.transactions;

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
}

type OpenDialog =
  | { kind: "create" }
  | { kind: "edit" | "delete"; transaction: Transaction }
  | null;

export const AMOUNT_COLOR = {
  income: "text-income",
  expense: "text-expense",
  transfer: "",
};

export function TransactionList({
  transactions,
  accounts,
  categories,
  today,
}: TransactionListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const accountById = new Map(accounts.map((item) => [item.id, item]));
  const categoryById = new Map(categories.map((item) => [item.id, item]));

  if (!accounts.some((account) => !account.archived) && !transactions.length) {
    return (
      <div className={`${card} flex flex-col items-center gap-4 p-8`}>
        <p>{t.needAccount}</p>
        <Link href="/finance/accounts" className={primaryButton}>
          {t.createAccount}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>

      {transactions.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty}</p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {transactions.map((transaction) => {
            const account = accountById.get(transaction.accountId);
            const toAccount = accountById.get(transaction.toAccountId ?? "");
            const category = categoryById.get(transaction.categoryId ?? "");
            const title =
              transaction.type === "transfer"
                ? t.types.transfer
                : `${t.types[transaction.type]}: ${category?.name ?? t.uncategorized}`;

            return (
              <li
                key={transaction.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4"
              >
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-medium wrap-anywhere">{title}</p>
                  <p className="text-sm text-subtle wrap-anywhere">
                    {formatDate(transaction.occurredOn)}
                    {" · "}
                    {toAccount
                      ? `${t.from} ${account?.name} ${t.to} ${toAccount.name}`
                      : account?.name}
                  </p>
                  {transaction.description && (
                    <p className="text-sm text-subtle wrap-anywhere">
                      {transaction.description}
                    </p>
                  )}
                </div>
                {account && (
                  <div className="flex flex-col items-end">
                    <Money
                      amount={transaction.amount}
                      currency={account.currency}
                      className={`font-bold ${AMOUNT_COLOR[transaction.type]}`}
                    />
                    {toAccount &&
                      transaction.toAmount !== null &&
                      toAccount.currency !== account.currency && (
                        <span className="text-sm text-subtle">
                          {t.received}{" "}
                          <Money
                            amount={transaction.toAmount}
                            currency={toAccount.currency}
                          />
                        </span>
                      )}
                  </div>
                )}
                <div className="flex">
                  <button
                    type="button"
                    className={quietButton}
                    aria-label={`${messages.common.edit} ${title}`}
                    onClick={() => setDialog({ kind: "edit", transaction })}
                  >
                    {messages.common.edit}
                  </button>
                  <button
                    type="button"
                    className={quietButton}
                    aria-label={`${messages.common.delete} ${title}`}
                    onClick={() => setDialog({ kind: "delete", transaction })}
                  >
                    {messages.common.delete}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <TransactionForm
          transaction={dialog.kind === "edit" ? dialog.transaction : undefined}
          accounts={accounts}
          categories={categories}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          path={`/finance/transactions/${dialog.transaction.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}
