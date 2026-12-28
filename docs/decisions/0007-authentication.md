# ADR 0007: Authentication

- Status: Accepted
- Date: 2026-12-28

## Context

The system holds the private data of one person. The phone reaches the API from outside the computer it runs on, so the API must know who is asking. The web app and the mobile app share the same API.

## Decision

- There is one user with an email and a password. There is no public sign-up.
- `npm run user:set` on the server sets the email and the password. It is also the way to recover a lost password. It signs out every device.
- Passwords are hashed with scrypt from Node.js, so no extra dependency is needed.
- A session is a random token that is valid for 30 days. The database stores only its SHA-256 hash. Unlike a signed token such as a JWT, a session can be ended at once.
- Browsers get the token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The mobile app gets it in the response and sends it in the `Authorization` header.
- Every route needs a session unless it is marked with `@Public()`. A new route is therefore closed by default.
- For a change that is authorized by the cookie, the API refuses requests that the browser marks as coming from another site or another port (`Sec-Fetch-Site`).
- After 10 attempts in 15 minutes without a success, the API refuses to sign anyone in until the window has passed.
- The web app sends visitors without a cookie to `/login` before rendering. This is only for convenience, because the API makes the decision.

## Consequences

- Someone who keeps guessing can stop the owner from signing in for a while. Devices that are already signed in keep working. A limit for each address needs a trusted proxy in front of the API.
- The count of attempts is kept in memory. A restart clears it, and it does not work across several API processes.
- The API speaks plain HTTP. Outside the local computer it needs HTTPS in front of it, because the password and the token are otherwise readable on the network.
- Sessions are not extended by use, so each device signs in again after 30 days.
- Two-step verification and a list of signed-in devices can be added later without changing the clients' sessions.
