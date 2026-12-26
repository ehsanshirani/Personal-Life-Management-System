-- The only user until authentication exists (LOCAL_OWNER_ID in src/shared/owner.ts).
INSERT INTO "users" ("id") VALUES ('00000000-0000-4000-8000-000000000001') ON CONFLICT DO NOTHING;
