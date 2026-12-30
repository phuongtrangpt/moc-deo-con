CREATE TABLE `item_details` (
	`item_id` text PRIMARY KEY NOT NULL,
	`image` text,
	`kitchen` integer,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `print_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text DEFAULT '' NOT NULL,
	`ticket` text NOT NULL,
	`status` text NOT NULL,
	`doubt` integer DEFAULT false NOT NULL,
	`error` text DEFAULT '' NOT NULL,
	`at` text NOT NULL,
	`queued` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `print_jobs_status_idx` ON `print_jobs` (`status`,`at`);