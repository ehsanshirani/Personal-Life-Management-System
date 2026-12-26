"use client";

import { useEffect } from "react";
import messages from "@/messages/fa.json";
import { card, primaryButton } from "@/shared/components/styles";

interface ErrorProps {
  error: unknown;
  retry: () => void;
}

export default function FinanceError({ error, retry }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className={`${card} flex flex-col items-center gap-4 p-8 text-center`}
    >
      <h1 className="text-lg font-bold">{messages.errors.title}</h1>
      <p>{messages.errors.load}</p>
      <button type="button" className={primaryButton} onClick={() => retry()}>
        {messages.common.retry}
      </button>
    </div>
  );
}
