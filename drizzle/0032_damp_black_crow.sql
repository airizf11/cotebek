ALTER TYPE "public"."audit_action" ADD VALUE 'DELETE_TRANSACTION' BEFORE 'CREATE_CUSTOMER';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CREATE_ASSET';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DELETE_ASSET';--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"purchase_cost" numeric(15, 2) NOT NULL,
	"purchase_date" timestamp with time zone NOT NULL,
	"useful_life_months" integer NOT NULL,
	"salvage_value" numeric(15, 2) DEFAULT '0' NOT NULL,
	"linked_transaction_ids" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_app_id_apps_id_fk" FOREIGN KEY ("app_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;