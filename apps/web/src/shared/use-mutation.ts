"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorMessage, type ErrorTexts } from "@plms/shared/api-error";
import messages from "@plms/shared/messages";

/** Sent on window after a successful change. */
export const DATA_CHANGED = "plms:data-changed";

interface Mutation extends ErrorTexts {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path below the API root, such as /finance/accounts. */
  path: string;
  body?: unknown;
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
