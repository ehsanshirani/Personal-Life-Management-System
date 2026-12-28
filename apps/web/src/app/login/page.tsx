import type { Metadata } from "next";
import messages from "@plms/shared/messages";
import { LoginForm } from "@/modules/auth/login-form";
import { card } from "@/shared/components/styles";

export const metadata: Metadata = { title: messages.auth.title };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <p className="mb-6 text-center font-bold">{messages.app.name}</p>
      <div className={`${card} p-6`}>
        <h1 className="mb-5 text-lg font-bold">{messages.auth.title}</h1>
        <LoginForm />
      </div>
    </main>
  );
}
