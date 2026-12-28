import "server-only";
import { TIME_ZONE, type IsoDate } from "@/modules/calendar/jalali";
import { apiGet } from "@/shared/api";
import type { EventRange } from "./types";

export const getEvents = (range: { from: IsoDate; to: IsoDate }) =>
  apiGet<EventRange>("/events", { ...range, timeZone: TIME_ZONE });
