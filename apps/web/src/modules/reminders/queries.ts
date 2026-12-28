import "server-only";
import { TIME_ZONE } from "@plms/shared/calendar/jalali";
import { apiGet } from "@/shared/api";
import type { ReminderList } from "@plms/shared/reminders/types";

export const getReminders = () =>
  apiGet<ReminderList>("/reminders", { timeZone: TIME_ZONE });
