ALTER TYPE "public"."account_type" ADD VALUE 'debt';--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "tags" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "checklist" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "frequency" "recurrence_frequency";--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "interval" integer;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "calendar" "calendar_system";--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "until" date;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_recurrence_is_complete" CHECK (num_nulls("tasks"."frequency", "tasks"."interval", "tasks"."calendar") in (0, 3) and ("tasks"."until" is null or "tasks"."frequency" is not null));--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_recurrence_is_valid" CHECK ("tasks"."interval" > 0 and "tasks"."until" >= "tasks"."due_on" and ("tasks"."frequency" is null or "tasks"."due_on" is not null));