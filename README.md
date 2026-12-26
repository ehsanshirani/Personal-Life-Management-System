# Personal Life Management System

One place to manage your time, money, and life.

- [Product specification](docs/product-specification.md)
- [ADR 0001: One NestJS backend for web and mobile](docs/decisions/0001-shared-nestjs-backend.md)

## Structure

| Path          | Stack               | Dev URL                 |
| ------------- | ------------------- | ----------------------- |
| `apps/web`    | Next.js             | <http://localhost:3100> |
| `apps/mobile` | React Native (Expo) | Expo dev server         |
| `apps/api`    | NestJS              | <http://localhost:4000> |

## Getting started

Install once from the repository root:

```bash
npm install
```

Then run each app in its own terminal:

```bash
npm run dev:api
npm run dev:web
npm run dev:mobile
```

## Configuration

| App    | Variable              | Default                                                      |
| ------ | --------------------- | ------------------------------------------------------------ |
| api    | `PORT`                | `4000`                                                       |
| api    | `CORS_ORIGINS`        | `http://localhost:3100` (comma-separated)                    |
| web    | `API_URL`             | `http://localhost:4000`                                      |
| mobile | `EXPO_PUBLIC_API_URL` | `http://localhost:4000` (`http://10.0.2.2:4000` on Android)  |

For web and mobile, copy the app's `.env.example` to `.env.local`. On a physical device, set `EXPO_PUBLIC_API_URL` to your computer's LAN address. The API reads its variables from the process environment.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
