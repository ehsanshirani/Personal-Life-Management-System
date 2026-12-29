"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import { DeleteDialog, Dialog, FormError } from "@/shared/components/dialog";
import { Form, SelectField, TextField } from "@/shared/components/form";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { parseAmount, toAmountInput } from "@plms/shared/finance/money";
import {
  ACCOUNT_TYPES,
  CURRENCIES,
  type Account,
  type AccountType,
  type Currency,
} from "@plms/shared/finance/types";
import { AmountField } from "./amount-field";
import { Money } from "./money";

const t = messages.accounts;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; account: Account } | null;

export function AccountList({ accounts }: { accounts: Account[] }) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  const close = () => setDialog(null);
  const sorted = accounts.toSorted(
    (a, b) => Number(a.archived) - Number(b.archived),
  );

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>
      <FormError message={error} />

      {accounts.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty}</p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {sorted.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4"
            >
              <div className="min-w-0 flex-1 basis-40">
                <p className="font-medium wrap-anywhere">{account.name}</p>
                <p className="text-sm text-subtle">
                  {t.types[account.type]}
                  {account.archived && ` · ${messages.common.archived}`}
                </p>
              </div>
              <Money
                amount={account.balance}
                currency={account.currency}
                className="font-bold"
              />
              <div className="flex flex-wrap">
                <button
                  type="button"
                  className={quietButton}
                  aria-label={`${messages.common.edit} ${account.name}`}
                  onClick={() => setDialog({ kind: "edit", account })}
                >
                  {messages.common.edit}
                </button>
                <button
                  type="button"
                  className={quietButton}
                  disabled={pending}
                  onClick={() =>
                    mutate({
                      method: "PATCH",
                      path: `/finance/accounts/${account.id}`,
                      body: { archived: !account.archived },
                    })
                  }
                >
                  {account.archived
                    ? messages.common.unarchive
                    : messages.common.archive}
                </button>
                <button
                  type="button"
                  className={quietButton}
                  aria-label={`${messages.common.delete} ${account.name}`}
                  onClick={() => setDialog({ kind: "delete", account })}
                >
                  {messages.common.delete}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <AccountForm
          account={dialog.kind === "edit" ? dialog.account : undefined}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          conflict={t.conflict}
          path={`/finance/accounts/${dialog.account.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}

interface AccountFormProps {
  account?: Account;
  onClose: () => void;
}

function AccountForm({ account, onClose }: AccountFormProps) {
  // Chosen once per form, so that submitting again cannot create it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<AccountType>(account?.type ?? "bank");
  const [currency, setCurrency] = useState<Currency>(
    account?.currency ?? "IRR",
  );
  const [openingBalance, setOpeningBalance] = useState(
    account ? toAmountInput(account.openingBalance, account.currency) : "0",
  );
  const [errors, setErrors] = useState<{ name?: string; balance?: string }>({});
  const { mutate, pending, error } = useMutation();

  async function submit() {
    const balance = parseAmount(openingBalance, currency);
    const nextErrors = {
      ...(!name.trim() && { name: messages.errors.required }),
      ...(balance === null && { balance: messages.errors.balance }),
    };
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = { name, type, openingBalance: balance };
    const saved = account
      ? await mutate({
          method: "PATCH",
          path: `/finance/accounts/${account.id}`,
          body,
        })
      : await mutate({
          method: "POST",
          path: "/finance/accounts",
          body: { id: newId, ...body, currency },
          conflict: t.createConflict,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={account ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={name}
          onChange={setName}
          error={errors.name}
          maxLength={100}
        />
        <SelectField
          label={t.type}
          value={type}
          onChange={setType}
          options={ACCOUNT_TYPES.map((value) => ({
            value,
            label: t.types[value],
          }))}
        />
        <SelectField
          label={t.currency}
          value={currency}
          onChange={setCurrency}
          disabled={account !== undefined}
          hint={t.currencyHint}
          options={CURRENCIES.map((value) => ({
            value,
            label: messages.currency[value],
          }))}
        />
        <AmountField
          label={t.openingBalance}
          currency={currency}
          value={openingBalance}
          onChange={setOpeningBalance}
          error={errors.balance}
        />
      </Form>
    </Dialog>
  );
}
