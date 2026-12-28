import { Suspense, type ReactNode } from "react";
import messages from "@plms/shared/messages";
import { card } from "./styles";

interface PageFrameProps {
  title: string;
  children: ReactNode;
}

/** The title renders at once, while the data below it streams in. */
export function PageFrame({ title, children }: PageFrameProps) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">{title}</h1>
      <Suspense
        fallback={
          <p role="status" className={`${card} p-8 text-center text-subtle`}>
            {messages.common.loading}
          </p>
        }
      >
        {children}
      </Suspense>
    </>
  );
}
