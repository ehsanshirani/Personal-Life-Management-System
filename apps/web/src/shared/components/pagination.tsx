import Link from "next/link";
import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import { secondaryButton } from "./styles";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}

export function Pagination({ page, pageSize, total, href }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (pageCount === 1 && page === 1) return null;

  return (
    <div className="flex items-center justify-center gap-4">
      {page > 1 && (
        <Link
          href={href(Math.min(page - 1, pageCount))}
          className={secondaryButton}
        >
          {messages.common.previousPage}
        </Link>
      )}
      <span>
        {messages.common.page} {toPersianDigits(page)}
      </span>
      {page < pageCount && (
        <Link href={href(page + 1)} className={secondaryButton}>
          {messages.common.nextPage}
        </Link>
      )}
    </div>
  );
}
