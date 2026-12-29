"use client";

import Link from "next/link";
import { accountOptions } from "@plms/shared/finance/accounts";
import {
  needsAccountAmount,
  type DebtTransferErrors,
  type DebtTransferInput,
} from "@plms/shared/finance/debts";
import { currencyOf } from "@plms/shared/finance/transaction-input";
import type { Account, Currency } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { SelectField } from "@/shared/components/form";
import { secondaryButton } from "@/shared/components/styles";
import { AmountField } from "./amount-field";

const t = messages.debts;

interface DebtTransferFieldsProps {
  input: DebtTransferInput;
  onChange: (part: Partial<DebtTransferInput>) => void;
  /** Of the debt. */
  currency: Currency;
  /** The money leaves the account, and does not arrive in it. */
  isOutgoing: boolean;
  accounts: Account[];
  errors: DebtTransferErrors;
}

/** The own account of a transfer, and its amount when the currency differs. */
export function DebtTransferFields({
  input,
  onChange,
  currency,
  isOutgoing,
  accounts,
  errors,
}: DebtTransferFieldsProps) {
  if (accounts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">{messages.transactions.needAccount}</p>
        <Link href="/finance/accounts" className={secondaryButton}>
          {messages.transactions.createAccount}
        </Link>
      </div>
    );
  }
  return (
    <>
      <SelectField
        label={
          isOutgoing
            ? messages.transactions.fromAccount
            : messages.transactions.toAccount
        }
        value={input.accountId}
        onChange={(accountId) => onChange({ accountId })}
        options={[
          { value: "", label: messages.transactions.choose },
          ...accountOptions(accounts),
        ]}
        error={errors.accountId}
      />
      {needsAccountAmount(input, currency, accounts) && (
        <AmountField
          label={t.accountAmount}
          currency={currencyOf(accounts, input.accountId)}
          value={input.accountAmount}
          onChange={(accountAmount) => onChange({ accountAmount })}
          error={errors.accountAmount}
        />
      )}
    </>
  );
}
