# ADR 0001: One NestJS backend for web and mobile

Status: Accepted (2026-12-24)

## Context

The product needs both a web and a mobile client. Next.js could host the backend itself, but both clients must share one backend.

## Decision

- Web: Next.js
- Mobile: React Native (Expo)
- Backend: NestJS, the only backend for both clients

## Consequences

- Business logic, validation, authorization, and database access live in `apps/api`.
- Next.js is a frontend only: no API routes or Server Actions for core logic.
- Web and mobile use the same HTTP API.
