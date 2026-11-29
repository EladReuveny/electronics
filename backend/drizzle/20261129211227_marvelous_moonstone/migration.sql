ALTER TABLE "orders" ADD COLUMN "stripe_session_id" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_stripe_session_id_key" UNIQUE("stripe_session_id");