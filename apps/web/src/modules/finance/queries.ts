import "server-only";
import { connection } from "next/server";
import type { IsoDate } from "@/modules/calendar/jalali";
import type { Account, Category, Summary, TransactionPage } from "./types";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

async function get<T>(
  path: string,
  query: Record<string, string | number | undefined> = {},
): Promise<T> {
  await connection();
  const url = new URL(`/finance/${path}`, API_URL);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`GET /finance/${path} failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const getAccounts = () => get<Account[]>("accounts");

export const getCategories = () => get<Category[]>("categories");

export const getSummary = (range: { from: IsoDate; to: IsoDate }) =>
  get<Summary>("summary", range);

export const getTransactions = (query: {
  from?: IsoDate;
  to?: IsoDate;
  type?: string;
  accountId?: string;
  categoryId?: string;
  limit: number;
  offset?: number;
}) => get<TransactionPage>("transactions", query);
