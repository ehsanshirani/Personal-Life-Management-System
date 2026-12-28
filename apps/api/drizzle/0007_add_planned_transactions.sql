CREATE TABLE "planned_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"type" "transaction_type" NOT NULL,
	"account_id" uuid NOT NULL,
	"amount" bigint NOT NULL,
	"to_account_id" uuid,
	"to_amount" bigint,
	"category_id" uuid,
	"start_on" date NOT NULL,
	"frequency" "recurrence_frequency",
	"interval" integer,
	"calendar" "calendar_system",
	"until" date,
	"settled_through" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "planned_transactions_amounts_positive" CHECK ("planned_transactions"."amount" > 0 and ("planned_transactions"."to_amount" is null or "planned_transactions"."to_amount" > 0)),
	CONSTRAINT "planned_transactions_transfer_shape" CHECK (case when "planned_transactions"."type" = 'transfer'
        then "planned_transactions"."to_account_id" is not null
          and "planned_transactions"."to_amount" is not null
          and "planned_transactions"."to_account_id" <> "planned_transactions"."account_id"
          and "planned_transactions"."category_id" is null
        else "planned_transactions"."to_account_id" is null and "planned_transactions"."to_amount" is null
      end),
	CONSTRAINT "planned_transactions_recurrence_is_complete" CHECK (num_nulls("planned_transactions"."frequency", "planned_transactions"."interval", "planned_transactions"."calendar") in (0, 3) and ("planned_transactions"."until" is null or "planned_transactions"."frequency" is not null)),
	CONSTRAINT "planned_transactions_recurrence_is_valid" CHECK ("planned_transactions"."interval" > 0 and "planned_transactions"."until" >= "planned_transactions"."start_on")
);
--> statement-breakpoint
ALTER TABLE "reminders" DROP CONSTRAINT "reminders_one_source";--> statement-breakpoint
ALTER TABLE "reminders" ADD COLUMN "planned_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "planned_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "planned_due_on" date;--> statement-breakpoint
ALTER TABLE "planned_transactions" ADD CONSTRAINT "planned_transactions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_transactions" ADD CONSTRAINT "planned_transactions_account_fk" FOREIGN KEY ("owner_id","account_id") REFERENCES "public"."accounts"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_transactions" ADD CONSTRAINT "planned_transactions_to_account_fk" FOREIGN KEY ("owner_id","to_account_id") REFERENCES "public"."accounts"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_transactions" ADD CONSTRAINT "planned_transactions_category_fk" FOREIGN KEY ("owner_id","category_id") REFERENCES "public"."categories"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "planned_transactions_owner_id_index" ON "planned_transactions" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "planned_transactions_account_id_index" ON "planned_transactions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "planned_transactions_to_account_id_index" ON "planned_transactions" USING btree ("to_account_id");--> statement-breakpoint
CREATE INDEX "planned_transactions_category_id_index" ON "planned_transactions" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_planned_id_planned_transactions_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned_transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_planned_id_planned_transactions_id_fk" FOREIGN KEY ("planned_id") REFERENCES "public"."planned_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transactions_planned_id_index" ON "transactions" USING btree ("planned_id");--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_planned_id_minutes_before_unique" UNIQUE("planned_id","minutes_before");--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_one_source" CHECK (num_nonnulls("reminders"."event_id", "reminders"."task_id", "reminders"."planned_id") = 1);