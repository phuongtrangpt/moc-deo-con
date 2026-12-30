CREATE TABLE `table_qr` (
	`table_id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `table_qr_token_unique` ON `table_qr` (`token`);