import type { Metadata } from "next";
import messages from "@plms/shared/messages";
import { CategoryList } from "@/modules/finance/components/category-list";
import { getCategories } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

export const metadata: Metadata = { title: messages.categories.title };

export default function CategoriesPage() {
  return (
    <PageFrame title={messages.categories.title}>
      <Categories />
    </PageFrame>
  );
}

async function Categories() {
  return <CategoryList categories={await getCategories()} />;
}
