import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import messages from "@plms/shared/messages";
import { GET } from "./route";

const t = messages.push.notification;

type Listener = (event: Record<string, unknown>) => void;

/** Runs the script that the browser gets, with stand-ins for its globals. */
async function startWorker(fetch = vi.fn()) {
  const listeners = new Map<string, Listener>();
  const showNotification = vi.fn();
  const openWindow = vi.fn();
  const matchAll = vi.fn().mockResolvedValue([]);
  const subscribe = vi.fn();
  const self = {
    addEventListener: (type: string, listener: Listener) =>
      listeners.set(type, listener),
    registration: { showNotification, pushManager: { subscribe } },
    clients: { matchAll, openWindow },
  };
  const script = await GET().text();
  // Date comes from here, so that the fake clock also counts in the worker.
  runInNewContext(script, { self, fetch, Response, URL, Date });

  async function dispatch(type: string, event: Record<string, unknown> = {}) {
    const waitUntil = vi.fn();
    const respondWith = vi.fn();
    listeners.get(type)?.({ ...event, waitUntil, respondWith });
    await Promise.all(waitUntil.mock.calls.flat());
    return respondWith.mock.calls[0]?.[0] as Promise<Response> | undefined;
  }
  return {
    dispatch,
    fetch,
    matchAll,
    openWindow,
    showNotification,
    subscribe,
    push: (json: () => unknown) => dispatch("push", { data: { json } }),
  };
}

test("the browser always asks for the newest worker", () => {
  const { headers } = GET();
  expect(headers.get("Cache-Control")).toBe("no-cache");
  expect(headers.get("Content-Type")).toContain("text/javascript");
});

describe("push", () => {
  beforeEach(() => {
    // In Tehran this is already 2027-01-02, which is 12 Dey 1405.
    vi.useFakeTimers({ now: new Date("2027-01-01T21:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const event = {
    type: "event",
    id: "a1",
    title: "Dentist",
    startOn: "2027-01-02",
    startTime: "10:30",
  };

  test("shows the source with its day and time", async () => {
    const worker = await startWorker();
    await worker.push(() => event);
    expect(worker.showNotification).toHaveBeenCalledWith(
      "Dentist",
      expect.objectContaining({
        body: `${messages.agenda.kinds.event}: ${messages.calendar.today}${messages.reminders.at} \u06f1\u06f0:\u06f3\u06f0`,
        tag: "a1",
        lang: "fa",
        dir: "rtl",
      }),
    );
  });

  test.each([
    ["2027-01-01", `\u06f1\u06f1 ${messages.calendar.months[9]}`],
    ["2027-01-03", messages.calendar.tomorrow],
    ["2027-01-04", `\u06f1\u06f4 ${messages.calendar.months[9]}`],
    ["2027-03-21", `\u06f1 ${messages.calendar.months[0]}`],
  ])("names the day %s", async (startOn, day) => {
    const worker = await startWorker();
    await worker.push(() => ({
      ...event,
      type: "task",
      startOn,
      startTime: null,
    }));
    expect(worker.showNotification.mock.calls[0][1].body).toBe(
      `${messages.reminders.taskDue}: ${day}`,
    );
  });

  test("shows a test", async () => {
    const worker = await startWorker();
    await worker.push(() => ({ type: "test" }));
    expect(worker.showNotification).toHaveBeenCalledWith(
      messages.app.name,
      expect.objectContaining({ body: t.test }),
    );
  });

  test.each([
    ["broken", () => JSON.parse("{")],
    ["null", () => null],
    ["of an unknown type", () => ({ ...event, type: "toString" })],
    ["without a title", () => ({ ...event, title: undefined })],
    ["with a wrong date", () => ({ ...event, startOn: "soon" })],
  ])("still shows a notification when the data is %s", async (_, json) => {
    const worker = await startWorker();
    await worker.push(json);
    expect(worker.showNotification).toHaveBeenCalledWith(
      messages.app.name,
      expect.objectContaining({ body: t.fallback }),
    );
  });

  test("still shows a notification without any data", async () => {
    const worker = await startWorker();
    await worker.dispatch("push", { data: null });
    expect(worker.showNotification).toHaveBeenCalledOnce();
  });
});

describe("a click on a notification", () => {
  const notification = { close: vi.fn() };

  test("opens the reminders", async () => {
    const worker = await startWorker();
    await worker.dispatch("notificationclick", { notification });
    expect(notification.close).toHaveBeenCalled();
    expect(worker.openWindow).toHaveBeenCalledWith("/reminders");
  });

  test("uses the window that is open", async () => {
    const worker = await startWorker();
    const window = { focus: vi.fn(), navigate: vi.fn() };
    worker.matchAll.mockResolvedValue([window]);
    await worker.dispatch("notificationclick", { notification });
    expect(window.focus).toHaveBeenCalled();
    expect(window.navigate).toHaveBeenCalledWith("/reminders");
    expect(worker.openWindow).not.toHaveBeenCalled();
  });

  test("leaves a window alone that the worker cannot navigate", async () => {
    const worker = await startWorker();
    const window = { focus: vi.fn(), navigate: vi.fn() };
    worker.matchAll.mockImplementation(async (options) =>
      options.includeUncontrolled ? [window] : [],
    );
    await worker.dispatch("notificationclick", { notification });
    expect(window.focus).not.toHaveBeenCalled();
    expect(worker.openWindow).toHaveBeenCalledWith("/reminders");
  });
});

describe("the offline page", () => {
  const page = { mode: "navigate", url: "https://plms.test/tasks" };

  test("is shown when a page cannot be reached", async () => {
    const worker = await startWorker(vi.fn().mockRejectedValue(new Error()));
    const response = await worker.dispatch("fetch", { request: page });
    const html = await response?.text();
    expect(html).toContain(messages.app.offline.title);
    expect(html).toContain(messages.common.retry);
    // It works without any other file.
    expect(html).not.toMatch(/src=|href=|url\(|@import/);
  });

  test("does not replace an answer of the server", async () => {
    const answer = new Response("page");
    const worker = await startWorker(vi.fn().mockResolvedValue(answer));
    expect(await worker.dispatch("fetch", { request: page })).toBe(answer);
  });

  test.each([
    { mode: "cors", url: "https://plms.test/api/reminders" },
    { mode: "navigate", url: "https://plms.test/api/export/data.json" },
  ])("leaves $mode requests to $url alone", async (request) => {
    const worker = await startWorker();
    expect(await worker.dispatch("fetch", { request })).toBeUndefined();
  });
});

test("a replaced subscription needs no session to subscribe again", async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });
  const worker = await startWorker(fetch);
  worker.subscribe.mockResolvedValue({ toJSON: () => ({}) });
  await worker.dispatch("pushsubscriptionchange", {
    newSubscription: null,
    oldSubscription: { options: { applicationServerKey: "old" } },
  });
  // The browser keeps it, and the app sends it after the next sign-in.
  expect(worker.subscribe).toHaveBeenCalledWith({
    userVisibleOnly: true,
    applicationServerKey: "old",
  });
});

test("a replaced subscription is sent to the API", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ publicKey: "k" }));
  const worker = await startWorker(fetch);
  const keys = { p256dh: "p", auth: "a" };
  worker.subscribe.mockResolvedValue({
    toJSON: () => ({ endpoint: "https://push.test/1", keys }),
  });
  await worker.dispatch("pushsubscriptionchange");
  const [url, { method, body }] = fetch.mock.calls[1];
  expect([method, url]).toEqual(["PUT", "/api/push/subscription"]);
  expect(JSON.parse(body)).toEqual({
    endpoint: "https://push.test/1",
    keys,
    timeZone: "Asia/Tehran",
  });
});
