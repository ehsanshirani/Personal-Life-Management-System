"use client";

import { useState } from "react";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { Dialog } from "@/shared/components/dialog";
import { Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";

const t = messages.debts;

interface DebtNameFormProps {
  debt: Account;
  onClose: () => void;
}

export function DebtNameForm({ debt, onClose }: DebtNameFormProps) {
  const [name, setName] = useState(debt.name);
  const [missing, setMissing] = useState(false);
  const { mutate, pending, error } = useMutation();

  async function submit() {
    setMissing(!name.trim());
    if (!name.trim()) return;
    const saved = await mutate({
      method: "PATCH",
      path: `/finance/accounts/${debt.id}`,
      body: { name },
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.editTitle} onClose={onClose}>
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
          error={missing ? messages.errors.required : undefined}
          maxLength={100}
        />
      </Form>
    </Dialog>
  );
}
