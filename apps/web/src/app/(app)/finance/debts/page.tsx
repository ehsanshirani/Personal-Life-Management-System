import type { Metadata } from "next";
import { io } from "next/cache";
import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { DebtList } from "@/modules/finance/components/debt-list";
import { getAccounts, getPlanned } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

export const metadata: Metadata = { title: messages.debts.title };

export default function DebtsPage() {
  return (
    <PageFrame title={messages.debts.title}>
      <Debts />
    </PageFrame>
  );
}

async function Debts() {
  await io(); // "Today" must be read for each request.
  const date = today();
  const [accounts, planned] = await Promise.all([getAccounts(), getPlanned()]);
  return <DebtList accounts={accounts} planned={planned} today={date} />;
}
