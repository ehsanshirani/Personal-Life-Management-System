import { beforeEach, describe, expect, test, vi } from "vitest";
import messages from "@plms/shared/messages";

const KEY = "-_8";
const keyBytes = (...bytes: number[]) => new Uint8Array(bytes).buffer;

function fakeSubscription(key = keyBytes(0xfb, 0xff)) {
  return {
    options: { applicationServerKey: key },
    unsubscribe: vi.fn(),
    toJSON: () => ({ endpoint: "e", keys: { p256dh: "p", auth: "a" } }),
  };
}

/** A browser with a service worker. Returns the module as after a page load. */
async function openBrowser({
  permission = "granted",
  answer = "granted",
  subscription = null as ReturnType<typeof fakeSubscription> | null,
  putStatus = 204,
} = {}) {
  let current = subscription;
  const track = (next: ReturnType<typeof fakeSubscription>) => {
    next.unsubscribe.mockImplementation(async () => {
      current = null;
      return true;
    });
    return next;
  };
  if (current) track(current);
  const pushManager = {
    getSubscription: vi.fn(async () => current),
    subscribe: vi.fn(async () => (current = track(fakeSubscription()))),
  };
  const registration = { pushManager };
  const serviceWorker = {
    register: vi.fn(async () => registration),
    getRegistration: vi.fn(async () => registration),
    ready: Promise.resolve(registration),
  };
  const notification = {
    permission,
    requestPermission: vi.fn(async () => (notification.permission = answer)),
  };
  const fetch = vi.fn(async (url: string, { method }: RequestInit) =>
    method === "GET"
      ? Response.json({ publicKey: KEY })
      : new Response(null, { status: method === "PUT" ? putStatus : 204 }),
  );
  vi.stubGlobal("navigator", {
    serviceWorker,
    userAgent: "",
    maxTouchPoints: 0,
  });
  vi.stubGlobal("window", { PushManager: {}, Notification: {} });
  vi.stubGlobal("Notification", notification);
  vi.stubGlobal("fetch", fetch);
  const sent = () =>
    fetch.mock.calls.map(([url, { method }]) => `${method} ${url}`);
  return { ...(await import("./push")), pushManager, serviceWorker, sent };
}

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
});

describe("the start of the app", () => {
  test("only registers the worker when notifications are off", async () => {
    const browser = await openBrowser({ permission: "default" });
    await browser.startPush();
    expect(browser.serviceWorker.register).toHaveBeenCalledOnce();
    expect(browser.sent()).toEqual([]);
  });

  test("sends an existing subscription once", async () => {
    const subscription = fakeSubscription();
    const browser = await openBrowser({ subscription });
    await Promise.all([browser.startPush(), browser.startPush()]);
    expect(browser.sent()).toEqual([
      "GET /api/push/key",
      "PUT /api/push/subscription",
    ]);
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
  });

  test("subscribes again when the server has another key", async () => {
    const subscription = fakeSubscription(keyBytes(1, 2));
    const browser = await openBrowser({ subscription });
    await browser.startPush();
    expect(subscription.unsubscribe).toHaveBeenCalledOnce();
    expect(browser.pushManager.subscribe).toHaveBeenCalledOnce();
    expect(await browser.readPushState()).toBe("on");
  });

  test("is silent when the API fails", async () => {
    const browser = await openBrowser({
      subscription: fakeSubscription(),
      putStatus: 500,
    });
    await expect(browser.startPush()).resolves.toBeUndefined();
  });
});

describe("turning on", () => {
  test("subscribes after the permission", async () => {
    const browser = await openBrowser({ permission: "default" });
    expect(await browser.readPushState()).toBe("off");
    await browser.turnOnPush();
    expect(await browser.readPushState()).toBe("on");
  });

  test("stays off when the API does not take the subscription", async () => {
    const browser = await openBrowser({ putStatus: 401 });
    await expect(browser.turnOnPush()).rejects.toThrow(
      messages.errors.signedOut,
    );
    expect(await browser.readPushState()).toBe("off");
  });

  test.each(["default", "denied"])(
    "does not subscribe when the answer is %s",
    async (answer) => {
      const browser = await openBrowser({ permission: "default", answer });
      await browser.turnOnPush().catch(() => undefined);
      expect(browser.sent()).toEqual([]);
      expect(await browser.readPushState()).toBe(
        answer === "denied" ? "denied" : "off",
      );
    },
  );
});

test("turning off removes the subscription on both sides", async () => {
  const browser = await openBrowser({ subscription: fakeSubscription() });
  await browser.turnOffPush();
  expect(browser.sent()).toEqual(["DELETE /api/push/subscription"]);
  expect(await browser.readPushState()).toBe("off");
});

test.each([
  ["iPhone", 5, false, "needsInstall"],
  ["iPhone", 5, true, "unsupported"],
  ["Macintosh", 5, false, "needsInstall"],
  ["Macintosh", 0, false, "unsupported"],
  ["Windows NT 10.0", 10, false, "unsupported"],
])(
  "without push on %s with %i touch points, installed: %s",
  async (userAgent, maxTouchPoints, matches, state) => {
    const { readPushState } = await openBrowser();
    vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
    vi.stubGlobal("window", { matchMedia: () => ({ matches }) });
    expect(await readPushState()).toBe(state);
  },
);
