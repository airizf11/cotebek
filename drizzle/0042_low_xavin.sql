ALTER TYPE "public"."transaction_category" ADD VALUE 'LOAN_OUT';--> statement-breakpoint
ALTER TYPE "public"."transaction_category" ADD VALUE 'LOAN_IN';--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "counterparty" varchar(100);