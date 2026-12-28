CREATE TYPE "public"."calendar_system" AS ENUM('jalali', 'gregorian');--> statement-breakpoint
CREATE TYPE "public"."recurrence_frequency" AS ENUM('daily', 'weekly', 'monthly', 'yearly');--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"start_on" date NOT NULL,
	"end_on" date NOT NULL,
	"start_time" time,
	"end_time" time,
	"time_zone" text,
	"frequency" "recurrence_frequency",
	"interval" integer,
	"calendar" "calendar_system",
	"until" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_time_is_complete" CHECK (num_nulls("events"."start_time", "events"."end_time", "events"."time_zone") in (0, 3)),
	CONSTRAINT "events_end_not_before_start" CHECK ("events"."end_on" > "events"."start_on" or ("events"."end_on" = "events"."start_on" and ("events"."start_time" is null or "events"."end_time" >= "events"."start_time"))),
	CONSTRAINT "events_recurrence_is_complete" CHECK (num_nulls("events"."frequency", "events"."interval", "events"."calendar") in (0, 3) and ("events"."until" is null or "events"."frequency" is not null)),
	CONSTRAINT "events_recurrence_is_valid" CHECK ("events"."interval" > 0 and "events"."until" >= "events"."start_on")
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "events_owner_id_start_on_index" ON "events" USING btree ("owner_id","start_on");