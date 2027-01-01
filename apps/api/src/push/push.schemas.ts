import { ECDH } from 'node:crypto';
import { z } from 'zod';
import { timeZone } from '../calendar/time-zone.schema.js';

const PUSH_HOSTS = ['fcm.googleapis.com', 'jmt17.google.com'];
const PUSH_DOMAINS = [
  '.push.services.mozilla.com',
  '.notify.windows.com',
  '.push.apple.com',
];

/**
 * The server sends requests to this address. Only push services of browsers
 * are allowed, so that nobody can point it at another server.
 */
function isPushService({ protocol, username, password, port, hostname }: URL) {
  return (
    protocol === 'https:' &&
    username === '' &&
    password === '' &&
    port === '' &&
    (PUSH_HOSTS.includes(hostname) ||
      PUSH_DOMAINS.some((domain) => hostname.endsWith(domain)))
  );
}

const endpoint = z
  .string()
  .transform((value, context) => {
    const url = URL.parse(value);
    // What was checked is stored, not the text that it was read from.
    if (url && isPushService(url)) return url.href;
    context.addIssue({ code: 'custom', message: 'unknown push service' });
    return z.NEVER;
  })
  // Checked last, because encoding can make an address longer.
  .pipe(z.string().max(2048));

/** Base64url of 65 bytes: a point on the curve, not compressed. */
const p256dh = z.base64url().length(87).refine(isPublicKey, 'invalid key');

function isPublicKey(value: string): boolean {
  try {
    ECDH.convertKey(value, 'prime256v1', 'base64url');
    return true;
  } catch {
    return false;
  }
}

export const subscribeSchema = z.strictObject({
  endpoint,
  keys: z.strictObject({
    p256dh,
    /** Base64url of 16 bytes. */
    auth: z.base64url().length(22),
  }),
  /** Where the user is. Decides when an all-day event or a task starts. */
  timeZone,
});
export type Subscribe = z.infer<typeof subscribeSchema>;
