import type { Metadata } from "next";
import { isDebt } from "@plms/shared/finance/accounts";
import messages from "@plms/shared/messages";
import { AccountList } from "@/modules/finance/components/account-list";
import { getAccounts } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

export const metadata: Metadata = { title: messages.accounts.title };

export default function AccountsPage() {
  return (
    <PageFrame title={messages.accounts.title}>
      <Accounts />
    </PageFrame>
  );
}

async function Accounts() {
  const accounts = await getAccounts();
  return (
    <AccountList accounts={accounts.filter((account) => !isDebt(account))} />
  );
}
