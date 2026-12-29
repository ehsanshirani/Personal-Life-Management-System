import messages from "@plms/shared/messages";
import { NavLinks } from "@/shared/components/nav-links";

const LINKS = [
  { href: "/finance", label: messages.nav.overview },
  { href: "/finance/transactions", label: messages.nav.transactions },
  { href: "/finance/planned", label: messages.nav.planned },
  { href: "/finance/budgets", label: messages.nav.budgets },
  { href: "/finance/reports", label: messages.nav.reports },
  { href: "/finance/debts", label: messages.nav.debts },
  { href: "/finance/accounts", label: messages.nav.accounts },
  { href: "/finance/categories", label: messages.nav.categories },
];

export default function FinanceLayout({ children }: LayoutProps<"/finance">) {
  return (
    <>
      <div className="-mt-4 mb-6">
        <NavLinks label={messages.nav.label} links={LINKS} />
      </div>
      {children}
    </>
  );
}
