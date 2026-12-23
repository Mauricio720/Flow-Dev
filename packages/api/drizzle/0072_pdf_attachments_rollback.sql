DELETE FROM "task_images" WHERE "content_type" = 'application/pdf';--> statement-breakpoint
ALTER TABLE "task_images" DROP CONSTRAINT "task_images_content_type_check";--> statement-breakpoint
ALTER TABLE "task_images" ADD CONSTRAINT "task_images_content_type_check" CHECK ("content_type" IN ('image/png','image/jpeg','image/gif','image/webp'));
