import { readFileSync } from "node:fs";
import path from "node:path";
import { TIME_ZONE } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { offlinePage } from "@/modules/push/offline-page";

/** What the worker cannot import, because it runs outside the app. */
const CONFIG = {
  timeZone: TIME_ZONE,
  offlinePage: offlinePage(),
  appName: messages.app.name,
  kinds: {
    event: messages.agenda.kinds.event,
    task: messages.reminders.taskDue,
    planned: messages.reminders.plannedDue,
  },
  today: messages.calendar.today,
  tomorrow: messages.calendar.tomorrow,
  at: messages.reminders.at,
  test: messages.push.notification.test,
  fallback: messages.push.notification.fallback,
};

/** The service worker. Its source is in modules/push/worker.js. */
export function GET() {
  const source = readFileSync(
    path.join(process.cwd(), "src/modules/push/worker.js"),
    "utf8",
  );
  return new Response(`const CONFIG = ${JSON.stringify(CONFIG)};\n${source}`, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
