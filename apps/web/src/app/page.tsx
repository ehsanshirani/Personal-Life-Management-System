import { Suspense } from "react";
import { ApiStatus } from "./api-status";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">
        Personal Life Management System
      </h1>
      <p className="text-lg opacity-70">
        One place to manage your time, money, and life.
      </p>
      <Suspense fallback={<p role="status">API: checking...</p>}>
        <ApiStatus />
      </Suspense>
    </main>
  );
}
