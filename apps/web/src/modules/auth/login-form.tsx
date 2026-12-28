"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import { Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { reloadTo } from "./reload-to";

const t = messages.auth;

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { mutate, pending, error } = useMutation({ refresh: false });
  const required = (value: string) =>
    submitted && !value.trim() ? messages.errors.required : undefined;

  async function submit() {
    setSubmitted(true);
    if (!email.trim() || !password) return;
    const signedIn = await mutate({
      method: "POST",
      path: "/auth/login",
      body: { email, password },
      unauthorized: t.wrong,
    });
    // A full load drops everything that was rendered without a session.
    if (signedIn) reloadTo("/");
  }

  return (
    <Form
      onSubmit={submit}
      pending={pending}
      error={error}
      submitLabel={t.signIn}
      pendingLabel={t.signingIn}
    >
      <TextField
        label={t.email}
        type="email"
        autoComplete="username"
        value={email}
        onChange={setEmail}
        error={required(email)}
        maxLength={254}
      />
      <TextField
        label={t.password}
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        error={required(password)}
        maxLength={200}
      />
    </Form>
  );
}
