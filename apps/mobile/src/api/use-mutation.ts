import { errorMessage, type ErrorTexts } from "@plms/shared/api-error";
import messages from "@plms/shared/messages";
import { useState } from "react";
import { useSession } from "@/session/session";
import { ApiError, type Change } from "./client";

export function describeError(error: unknown, texts?: ErrorTexts): string {
  return error instanceof ApiError
    ? errorMessage(error.status, texts)
    : messages.errors.network;
}

/** Sends a change to the API. The caller reloads or leaves the screen. */
export function useMutation() {
  const { api } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function mutate(change: Change, texts?: ErrorTexts): Promise<boolean> {
    setPending(true);
    setError(undefined);
    try {
      await api.send(change);
      return true;
    } catch (error) {
      setError(describeError(error, texts));
      return false;
    } finally {
      setPending(false);
    }
  }

  return { mutate, pending, error };
}
