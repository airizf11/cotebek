ALTER TABLE "api_keys" ADD COLUMN "role" varchar(20);--> statement-breakpoint
ALTER TABLE "audit_logs" ADD COLUMN "team_member_id" uuid;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE set null ON UPDATE no action;