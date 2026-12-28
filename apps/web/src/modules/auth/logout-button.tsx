"use client";

import messages from "@plms/shared/messages";
import { quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { reloadTo } from "./reload-to";

export function LogoutButton() {
  const { mutate, pending, error } = useMutation({ refresh: false });

  return (
    <div className="flex items-center gap-2">
      <span role="alert" className="text-sm text-danger empty:hidden">
        {error}
      </span>
      <button
        type="button"
        className={quietButton}
        disabled={pending}
        onClick={async () => {
          const signedOut = await mutate({
            method: "POST",
            path: "/auth/logout",
          });
          // A full load also clears the personal data that the page holds.
          if (signedOut) reloadTo("/login");
        }}
      >
        {messages.auth.signOut}
      </button>
    </div>
  );
}
