# ADR 0022: Notifications with Web Push

- Status: Accepted
- Date: 2027-01-01

## Context

Reminders ([ADR 0006](0006-reminders.md)) were shown only while the app was open. They should also arrive when it is closed, once and on time, without an account at another company and without setup by the user.

## Decision

- Notifications use Web Push, which every current browser supports. The server sends each message to the push service of the browser. The message is encrypted for that browser.
- The server creates its key pair on first use and stores it in the database.
- A subscription belongs to a session, one for each. Signing out, a password change on another device, or the end of the session ends it. When the same browser signs in again, the new session takes it over. What the browser shows is in [ADR 0023](0023-installable-web-app.md).
- A message holds the title, the kind, and the day and time of the source. It holds no amounts.
- The API looks for due reminders at each full minute, with a timer of its own and the same calculation as `GET /reminders`. It uses the time zone that the browser sent.
- Only times after the browser subscribed and from the last 24 hours are sent. The push service forgets a message after the same 24 hours. A dismissed reminder is not sent.
- Each delivery is claimed in the database before it is sent, so two processes cannot send it twice. If the server stops between sending and storing the result, that reminder is not sent again.
- Network errors and the statuses 429 and 5xx are tried again after 1, 5, 15, and 60 minutes. 404 and 410 end the subscription. Other statuses are not tried again.
- The address of a subscription comes from the client, and the server sends requests to it. Only HTTPS addresses of the known push services are accepted, and redirects are not followed.
- Push services want to know who sends. They get the public address of the app from `CORS_ORIGINS`, not the email of the user. Apple refuses `localhost`, so development uses `https://example.com`.
- Addresses, keys, and titles are not logged.

## Consequences

- A browser with another push service gets no notifications until its host is added to `push.schemas.ts`.
- After a request without an answer, the message may have arrived and is sent again. The second notification replaces the first one, because both have the id of the reminder.
- A reminder is lost if the server stops at the moment of sending. The list in the app still shows it.
- When the time zone of a browser changes, it gets only the reminders from then on.
- In deployment, the API has access to the internet.
- The push tables are not part of the export. A backup of the database holds the private key and the subscriptions.
- The mobile app has no push notifications yet.
