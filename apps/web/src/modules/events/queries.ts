import "server-only";
import { TIME_ZONE, type IsoDate } from "@plms/shared/calendar/jalali";
import { apiGet } from "@/shared/api";
import type { EventRange } from "@plms/shared/events/types";

export const getEvents = (range: { from: IsoDate; to: IsoDate }) =>
  apiGet<EventRange>("/events", { ...range, timeZone: TIME_ZONE });
