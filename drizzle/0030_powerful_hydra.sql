ALTER TYPE "public"."audit_action" ADD VALUE 'CREATE_API_KEY';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'REVOKE_API_KEY';--> statement-breakpoint
ALTER TABLE "api_keys" ALTER COLUMN "key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "apps" ALTER COLUMN "api_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "api_keys" ADD COLUMN "key_hash" varchar(64) NOT NULL;--> statement-breakpoint
ALTER TABLE "api_keys" ADD COLUMN "key_prefix" varchar(16) NOT NULL;--> statement-breakpoint
ALTER TABLE "apps" ADD COLUMN "join_code" varchar(20);--> statement-breakpoint
ALTER TABLE "audit_logs" ADD COLUMN "api_key_id" uuid;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_api_key_id_api_keys_id_fk" FOREIGN KEY ("api_key_id") REFERENCES "public"."api_keys"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_key_hash_unique" UNIQUE("key_hash");--> statement-breakpoint
ALTER TABLE "apps" ADD CONSTRAINT "apps_join_code_unique" UNIQUE("join_code");