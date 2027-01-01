/**
 * The service worker, served by app/sw.js/route.ts, which puts CONFIG in front
 * of it. It stores nothing: no page, no file, and no personal data.
 */
/* global CONFIG */

const REMINDERS = "/reminders";

// Nothing is cached, so a new version can take over from the old one at once.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate") return;
  // A download must fail, and not save the offline page as its file.
  if (new URL(request.url).pathname.startsWith("/api/")) return;
  event.respondWith(fetch(request).catch(offlineResponse));
});

function offlineResponse() {
  return new Response(CONFIG.offlinePage, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

// Browsers require a notification for every push, also for a broken one.
self.addEventListener("push", (event) => {
  const { title, body, tag } = readPush(event.data);
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // The next occurrence of an event has the same tag and must be noticed.
      renotify: true,
      lang: "fa",
      dir: "rtl",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
    }),
  );
});

function readPush(data) {
  try {
    const push = data.json();
    if (push.type === "test") {
      return { title: CONFIG.appName, body: CONFIG.test, tag: "test" };
    }
    if (push.title && push.id && Object.hasOwn(CONFIG.kinds, push.type)) {
      const time = push.startTime
        ? CONFIG.at + " " + toPersianDigits(push.startTime)
        : "";
      return {
        title: push.title,
        body: `${CONFIG.kinds[push.type]}: ${formatDay(push.startOn)}${time}`,
        tag: push.id,
      };
    }
  } catch {
    // The neutral notification follows.
  }
  return { title: CONFIG.appName, body: CONFIG.fallback, tag: "fallback" };
}

function formatDay(date) {
  const day = new Date(`${date}T00:00:00Z`);
  const daysLeft = (day - startOfToday()) / 86_400_000;
  if (daysLeft === 0) return CONFIG.today;
  if (daysLeft === 1) return CONFIG.tomorrow;
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  }).format(day);
}

/** Today where the user is, as 00:00 UTC like the dates of the API. */
function startOfToday() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: CONFIG.timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

function toPersianDigits(text) {
  return text.replace(/\d/g, (digit) =>
    String.fromCharCode(0x06f0 + Number(digit)),
  );
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openReminders());
});

async function openReminders() {
  // Only the windows of this worker, because it cannot navigate the others.
  const [window] = await self.clients.matchAll({ type: "window" });
  if (!window) return self.clients.openWindow(REMINDERS);
  await window.focus();
  return window.navigate(REMINDERS);
}

self.addEventListener("pushsubscriptionchange", (event) =>
  event.waitUntil(renewSubscription(event)),
);

/** When the API does not take it, the app sends it again at its next start. */
async function renewSubscription({ oldSubscription, newSubscription }) {
  const subscription =
    newSubscription ??
    (await self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      // The old key first, because the API needs a session.
      applicationServerKey:
        oldSubscription?.options.applicationServerKey ?? (await findKey()),
    }));
  const { endpoint, keys } = subscription.toJSON();
  await fetch("/api/push/subscription", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint, keys, timeZone: CONFIG.timeZone }),
  });
}

async function findKey() {
  const response = await fetch("/api/push/key");
  if (!response.ok) throw new Error(`No key: ${response.status}`);
  const { publicKey } = await response.json();
  return publicKey;
}
