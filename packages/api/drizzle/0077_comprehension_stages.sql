ALTER TABLE "comprehension_requests" ADD COLUMN "stage" text;
--> statement-breakpoint
ALTER TABLE "comprehension_requests" ADD COLUMN "knowledge" jsonb;
--> statement-breakpoint
ALTER TABLE "comprehension_requests" ADD CONSTRAINT "comprehension_requests_stage_check" CHECK ("stage" in ('reading','composing'));
--> statement-breakpoint
ALTER TABLE "comprehension_images" ADD COLUMN "identity" text;
--> statement-breakpoint
ALTER TABLE "comprehension_images" ADD CONSTRAINT "comprehension_images_identity_check" CHECK (char_length("identity") = 64);
