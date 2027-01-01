# ADR 0023: Installable web app

- Status: Accepted
- Date: 2027-01-01

## Context

The web app is opened every day, also from a phone. It should open like an app, and reminders should arrive while it is closed. The data is private and changes on several devices.

## Decision

- The web app has a manifest and icons, so the browser can install it. The app shows no install banner of its own; the settings page says where to find the command.
- A service worker at `/sw.js` shows notifications and an offline page. It caches nothing: no page, no file, and no personal data. The offline page is a part of the worker itself.
- Because nothing is cached, a new version of the worker takes over at once.
- The worker is plain JavaScript in `modules/push/worker.js`. A route handler puts the Persian texts and the offline page in front of it, because only `fa.json` may hold Persian.
- A notification shows the title, the kind, and the day and time of the source, but no amounts. A push that cannot be read still shows a neutral notification, because browsers require one for every push.
- A click on a notification opens `/reminders` in the open window of the app, or in a new one.
- The permission is asked for only after a click in the settings.
- A subscription belongs to the session. The app sends the subscription of the browser again at each start, so notifications continue after a new sign-in.
- Signing out does not unsubscribe the browser. The server deletes the subscription with the session, so nothing arrives until the next sign-in on that browser.
- When the key of the server changes, the browser subscribes again at the next start.

## Consequences

- Nothing can be read or added without a network.
- Notifications need HTTPS, except on `localhost`. On an iPhone or iPad they need the app on the home screen.
- A click on a notification leaves the page that is open, including a form that is not saved.
- The colors of the manifest and the offline page repeat the tokens of `globals.css`. A test compares them.
