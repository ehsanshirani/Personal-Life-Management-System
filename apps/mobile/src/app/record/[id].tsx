import { isOpen, type PlannedTransaction } from "@plms/shared/finance/planned";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import type { Api } from "@/api/client";
import { useLoad } from "@/api/use-load";
import { RecordForm } from "@/finance/record-form";
import { Button } from "@/ui/button";
import { EmptyCard } from "@/ui/card";
import { useCloseForm } from "@/ui/form-screen";
import { LoadState, Screen } from "@/ui/screen";

export default function RecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(
    async (api: Api) => {
      const [planned, accounts] = await Promise.all([
        api.get<PlannedTransaction>(
          `/finance/planned/${encodeURIComponent(id)}`,
        ),
        api.get<Account[]>("/finance/accounts"),
      ]);
      return { planned, accounts };
    },
    [id],
  );
  const { data, failed, reload } = useLoad(load);
  const closeForm = useCloseForm();

  if (data && isOpen(data.planned)) {
    // The key starts the form again when another due date is next.
    return (
      <RecordForm
        key={data.planned.nextOn}
        planned={data.planned}
        accounts={data.accounts}
      />
    );
  }
  return (
    <Screen
      title={messages.planned.recordTitle}
      action={
        <Button
          variant="quiet"
          label={messages.common.cancel}
          onPress={closeForm}
        />
      }
    >
      {data ? (
        <EmptyCard text={messages.planned.finished} />
      ) : (
        <LoadState failed={failed} hasData={false} onRetry={reload} />
      )}
    </Screen>
  );
}
