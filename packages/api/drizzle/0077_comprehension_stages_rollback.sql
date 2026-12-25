ALTER TABLE "comprehension_images" DROP CONSTRAINT "comprehension_images_identity_check";
--> statement-breakpoint
ALTER TABLE "comprehension_images" DROP COLUMN "identity";
--> statement-breakpoint
ALTER TABLE "comprehension_requests" DROP CONSTRAINT "comprehension_requests_stage_check";
--> statement-breakpoint
ALTER TABLE "comprehension_requests" DROP COLUMN "knowledge";
--> statement-breakpoint
ALTER TABLE "comprehension_requests" DROP COLUMN "stage";
