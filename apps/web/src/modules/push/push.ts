import { errorMessage } from "@plms/shared/api-error";
import { TIME_ZONE } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";

const t = messages.push;

export type PushState = keyof typeof t.states;

/** An error whose message is meant for the user. */
export class PushError extends Error {}

async function request(
  method: "GET" | "PUT" | "POST" | "DELETE",
  path: string,
  { body, texts = {} }: { body?: unknown; texts?: Record<number, string> } = {},
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api/push${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new PushError(messages.errors.network);
  }
  if (!response.ok) {
    throw new PushError(
      texts[response.status] ?? errorMessage(response.status),
    );
  }
  return response;
}

const register = () =>
  navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });

/** The subscription for the current key of the server, sent to the API. */
async function subscribe(registration: ServiceWorkerRegistration) {
  const response = await request("GET", "/key");
  const { publicKey } = (await response.json()) as { publicKey: string };

  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !hasKey(subscription, publicKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });

  const { endpoint, keys } = subscription.toJSON();
  await request("PUT", "/subscription", {
    body: { endpoint, keys, timeZone: TIME_ZONE },
  });
}

export function hasKey(
  subscription: Pick<PushSubscription, "options">,
  publicKey: string,
): boolean {
  const key = subscription.options.applicationServerKey;
  // A browser that does not tell the key must not subscribe again every time.
  if (!key) return true;
  const base64 = btoa(String.fromCharCode(...new Uint8Array(key)));
  const base64Url = base64.replaceAll("+", "-").replaceAll("/", "_");
  return base64Url.replaceAll("=", "") === publicKey.replaceAll("=", "");
}

let started: Promise<void> | undefined;

/**
 * Registers the worker, once per page load. A browser that is subscribed
 * already sends its subscription again, because it belongs to the session and
 * the user may have signed in again. Errors are silent: the next start tries
 * again.
 */
export function startPush(): Promise<void> {
  return (started ??= start().catch(() => undefined));
}

async function start() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await register();
  if ((await readPushState()) === "on") await subscribe(registration);
}

export async function readPushState(): Promise<PushState> {
  const isSupported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  if (!isSupported) return needsInstall() ? "needsInstall" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "default") return "off";
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  return subscription ? "on" : "off";
}

/** Apple offers push only to an app that was opened from the home screen. */
function needsInstall(): boolean {
  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // An iPad presents itself as a Mac, but no Mac has a touch screen.
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return isIos && !window.matchMedia("(display-mode: standalone)").matches;
}

/** Must run in a click, because it asks for the permission. */
export async function turnOnPush(): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission === "default") throw new PushError(t.dismissed);
  if (permission === "denied") return;

  await register();
  // Only an active worker can subscribe.
  const registration = await navigator.serviceWorker.ready;
  try {
    await subscribe(registration);
  } catch (error) {
    // A subscription that the server does not know would look turned on.
    await unsubscribe();
    throw error;
  }
}

export async function turnOffPush(): Promise<void> {
  await request("DELETE", "/subscription");
  await unsubscribe();
}

async function unsubscribe() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
}

export async function sendTestPush(): Promise<void> {
  await request("POST", "/test", {
    texts: { 404: t.unknownDevice, 502: t.testFailed },
  });
}
