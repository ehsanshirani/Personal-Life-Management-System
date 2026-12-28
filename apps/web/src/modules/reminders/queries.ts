import "server-only";
import { TIME_ZONE } from "@/modules/calendar/jalali";
import { apiGet } from "@/shared/api";
import type { ReminderList } from "./types";

export const getReminders = () =>
  apiGet<ReminderList>("/reminders", { timeZone: TIME_ZONE });
