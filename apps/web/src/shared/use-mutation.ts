"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import messages from "@/messages/fa.json";

/** Sent on window after a successful change. */
export const DATA_CHANGED = "plms:data-changed";

interface Mutation {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path below the API root, such as /finance/accounts. */
  path: string;
  body?: unknown;
  /** Shown when the API answers 409. */
  conflict?: string;
  /** Shown when the API answers 401. By default, that the session has ended. */
  unauthorized?: string;
}

function errorMessage(
  status: number,
  { conflict, unauthorized }: Mutation,
): string {
  if (status === 401) return unauthorized ?? messages.errors.signedOut;
  if (status === 429) return messages.errors.tooMany;
  if (status === 409 && conflict) return conflict;
  if (status === 400) return messages.errors.invalid;
  if (status === 404) return messages.errors.notFound;
  if (status >= 500) return messages.errors.network;
  return messages.errors.unknown;
}

/**
 * Sends a change to the API and refreshes the server-rendered data on success.
 * Without refresh, the caller leaves the page.
 */
export function useMutation({ refresh = true } = {}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mutate(mutation: Mutation): Promise<boolean> {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api${mutation.path}`, {
        method: mutation.method,
        headers:
          mutation.body === undefined
            ? undefined
            : { "Content-Type": "application/json" },
        body:
          mutation.body === undefined
            ? undefined
            : JSON.stringify(mutation.body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        setError(errorMessage(response.status, mutation));
        return false;
      }
      if (refresh) {
        router.refresh();
        window.dispatchEvent(new Event(DATA_CHANGED));
      }
      return true;
    } catch {
      setError(messages.errors.network);
      return false;
    } finally {
      setPending(false);
    }
  }

  return { mutate, pending, error };
}
