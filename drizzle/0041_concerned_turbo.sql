CREATE TYPE "public"."feedback_source" AS ENUM('APP', 'GOOGLE_FORM');--> statement-breakpoint
CREATE TYPE "public"."feedback_status" AS ENUM('OPEN', 'IN_PROGRESS', 'DONE');--> statement-breakpoint
CREATE TYPE "public"."feedback_target" AS ENUM('COTE', 'BUSINESS');--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CREATE_PRODUCT_FEEDBACK';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'UPDATE_PRODUCT_FEEDBACK_STATUS';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'REVEAL_PRODUCT_FEEDBACK_IDENTITY';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CREATE_CHANNEL_LINK_CODE';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'LINK_NOTIFICATION_CHANNEL';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'CONNECT_WHATSAPP';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'UPDATE_NOTIFICATION_SETTING';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'SEND_ORDER_WHATSAPP';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'UNLINK_NOTIFICATION_CHANNEL';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'DISCONNECT_WHATSAPP';--> statement-breakpoint
CREATE TABLE "product_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app_id" uuid,
	"target" "feedback_target" NOT NULL,
	"source" "feedback_source" DEFAULT 'APP' NOT NULL,
	"submitted_by" uuid,
	"submitted_email_raw" varchar(255),
	"submitted_role" varchar(20) NOT NULL,
	"ratings" jsonb DEFAULT '{}'::jsonb,
	"message" text,
	"status" "feedback_status" DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "product_feedback" ADD CONSTRAINT "product_feedback_app_id_apps_id_fk" FOREIGN KEY ("app_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_feedback" ADD CONSTRAINT "product_feedback_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_feedback_target_idx" ON "product_feedback" USING btree ("target");--> statement-breakpoint
CREATE INDEX "product_feedback_app_idx" ON "product_feedback" USING btree ("app_id");