"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import messages from "@plms/shared/messages";
import { useMutation } from "@/shared/use-mutation";
import { dangerButton, secondaryButton } from "./styles";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Opens when mounted. The parent unmounts it in onClose. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // React applies autoFocus while the dialog is still closed, which does nothing.
    dialog?.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-foreground backdrop:bg-black/50"
    >
      <h2 id={titleId} className="mb-5 text-lg font-bold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

interface DeleteDialogProps {
  title: string;
  body: string;
  path: string;
  conflict?: string;
  onClose: () => void;
}

export function DeleteDialog({
  title,
  body,
  path,
  conflict,
  onClose,
}: DeleteDialogProps) {
  const { mutate, pending, error } = useMutation();

  return (
    <Dialog title={title} onClose={onClose}>
      <p>{body}</p>
      <FormError message={error} />
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={dangerButton}
          disabled={pending}
          onClick={async () => {
            if (await mutate({ method: "DELETE", path, conflict })) onClose();
          }}
        >
          {pending ? messages.common.deleting : messages.common.delete}
        </button>
        <button
          type="button"
          data-focus-first
          className={secondaryButton}
          onClick={onClose}
        >
          {messages.common.cancel}
        </button>
      </div>
    </Dialog>
  );
}

export function FormError({ message }: { message: string | null }) {
  return (
    <div role="alert" className="text-sm text-danger">
      {message && <p className="mt-4">{message}</p>}
    </div>
  );
}
