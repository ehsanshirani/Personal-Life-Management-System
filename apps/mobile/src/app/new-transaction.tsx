import type { Api } from "@/api/client";
import { useLoad } from "@/api/use-load";
import { TransactionForm } from "@/finance/transaction-form";
import { Button } from "@/ui/button";
import { useCloseForm } from "@/ui/form-screen";
import { LoadState, Screen } from "@/ui/screen";
import type { Account, Category } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";

async function loadChoices(api: Api) {
  const [accounts, categories] = await Promise.all([
    api.get<Account[]>("/finance/accounts"),
    api.get<Category[]>("/finance/categories"),
  ]);
  return {
    accounts: accounts.filter((account) => !account.archived),
    categories: categories.filter((category) => !category.archived),
  };
}

export default function NewTransactionScreen() {
  const { data, failed, reload } = useLoad(loadChoices);
  const closeForm = useCloseForm();
  if (data) return <TransactionForm {...data} />;
  return (
    <Screen
      title={messages.transactions.new}
      action={
        <Button
          variant="quiet"
          label={messages.common.cancel}
          onPress={closeForm}
        />
      }
    >
      <LoadState failed={failed} hasData={false} onRetry={reload} />
    </Screen>
  );
}
