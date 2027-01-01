import { describe, expect, it } from 'vitest';
import { generateVAPIDKeys } from 'web-push';
import { subscribeSchema } from './push.schemas.js';

const valid = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc:def',
  keys: { p256dh: generateVAPIDKeys().publicKey, auth: 'A'.repeat(22) },
  timeZone: 'Asia/Tehran',
};
const accepts = (change: object) =>
  subscribeSchema.safeParse({ ...valid, ...change }).success;

describe('subscribeSchema', () => {
  it.each([
    'https://fcm.googleapis.com/wp/abc',
    'https://jmt17.google.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc%2b',
    'https://web.push.apple.com/abc',
  ])('accepts %s', (endpoint) => {
    expect(subscribeSchema.parse({ ...valid, endpoint }).endpoint).toBe(
      endpoint,
    );
  });

  it.each([
    'http://fcm.googleapis.com/a',
    'https://fcm.googleapis.com:8443/a',
    'https://user:secret@fcm.googleapis.com/a',
    'https://fcm.googleapis.com@127.0.0.1/a',
    'https://127.0.0.1/a#.push.apple.com',
    'https://127.0.0.1\\.push.apple.com/a',
    'https://evil.example/fcm.googleapis.com',
    'https://fcm.googleapis.com.evil.example/a',
    'https://evilfcm.googleapis.com/a',
    'https://evilpush.apple.com/a',
    'https://push.apple.com/a',
    'https://localhost/a',
    'not a url',
    `https://fcm.googleapis.com/${'a'.repeat(2048)}`,
    `https://fcm.googleapis.com/${'\u00e9'.repeat(1000)}`,
  ])('refuses %s', (endpoint) => {
    expect(accepts({ endpoint })).toBe(false);
  });

  it('stores the address that it checked', () => {
    const endpoint = ' https://FCM.googleapis.com:443/a\tb ';
    expect(subscribeSchema.parse({ ...valid, endpoint }).endpoint).toBe(
      'https://fcm.googleapis.com/ab',
    );
  });

  it('refuses keys of another length or format', () => {
    const { p256dh, auth } = valid.keys;
    for (const keys of [
      { p256dh, auth: 'A'.repeat(21) },
      { p256dh, auth: `${'A'.repeat(21)}+` },
      { p256dh: p256dh.slice(1), auth },
      // The right length, but not a point on the curve.
      { p256dh: `B${'A'.repeat(86)}`, auth },
      { p256dh },
    ]) {
      expect(accepts({ keys })).toBe(false);
    }
  });

  it('refuses an unknown time zone', () => {
    expect(accepts({ timeZone: 'Mars/Olympus' })).toBe(false);
  });
});
