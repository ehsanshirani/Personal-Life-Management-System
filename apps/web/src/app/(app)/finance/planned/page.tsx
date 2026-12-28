import type { Metadata } from "next";
import { io } from "next/cache";
import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { PlannedList } from "@/modules/finance/components/planned-list";
import {
  getAccounts,
  getCategories,
  getPlanned,
} from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

export const metadata: Metadata = { title: messages.planned.title };

export default function PlannedPage() {
  return (
    <PageFrame title={messages.planned.title}>
      <Planned />
    </PageFrame>
  );
}

async function Planned() {
  await io(); // "Today" must be read for each request.
  const date = today();
  const [planned, accounts, categories] = await Promise.all([
    getPlanned(),
    getAccounts(),
    getCategories(),
  ]);
  return (
    <PlannedList
      planned={planned}
      accounts={accounts}
      categories={categories}
      today={date}
    />
  );
}
