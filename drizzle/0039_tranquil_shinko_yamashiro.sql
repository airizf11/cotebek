CREATE INDEX "audit_logs_app_created_idx" ON "audit_logs" USING btree ("app_id","created_at");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orders_app_created_idx" ON "orders" USING btree ("app_id","created_at");--> statement-breakpoint
CREATE INDEX "transactions_app_created_idx" ON "transactions" USING btree ("app_id","created_at");--> statement-breakpoint
CREATE INDEX "transactions_reference_idx" ON "transactions" USING btree ("reference_id");--> statement-breakpoint
CREATE INDEX "transaction_items_tx_idx" ON "transaction_items" USING btree ("transaction_id");