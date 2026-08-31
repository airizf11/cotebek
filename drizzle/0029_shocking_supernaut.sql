CREATE TYPE "public"."business_type" AS ENUM('JASA', 'FNB', 'RETAIL', 'PERSONAL', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."subscription_plan" AS ENUM('FREE', 'PAID', 'RIZIYAN');--> statement-breakpoint
CREATE TABLE "app_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"business_name" varchar(255) NOT NULL,
	"business_type" "business_type",
	"short_description" text,
	"status" "submission_status" DEFAULT 'PENDING' NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"rejection_reason" text,
	"resulting_app_id" uuid,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "apps" ADD COLUMN "plan" "subscription_plan" DEFAULT 'FREE' NOT NULL;--> statement-breakpoint
ALTER TABLE "app_submissions" ADD CONSTRAINT "app_submissions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_submissions" ADD CONSTRAINT "app_submissions_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_submissions" ADD CONSTRAINT "app_submissions_resulting_app_id_apps_id_fk" FOREIGN KEY ("resulting_app_id") REFERENCES "public"."apps"("id") ON DELETE no action ON UPDATE no action;