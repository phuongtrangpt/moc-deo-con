CREATE TABLE `inventory_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`type` text NOT NULL,
	`qty` integer NOT NULL,
	`amount` integer,
	`entered` text DEFAULT '' NOT NULL,
	`document_id` text,
	`order_id` text,
	`day` text NOT NULL,
	`at` text NOT NULL,
	`by_user_id` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`document_id`) REFERENCES `stock_documents`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `inventory_tx_product_day_idx` ON `inventory_transactions` (`product_id`,`day`,`type`,`qty`);--> statement-breakpoint
CREATE INDEX `inventory_tx_document_idx` ON `inventory_transactions` (`document_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_tx_order_product_uq` ON `inventory_transactions` (`order_id`,`product_id`);--> statement-breakpoint
CREATE TABLE `product_units` (
	`product_id` text NOT NULL,
	`name` text NOT NULL,
	`factor` integer NOT NULL,
	PRIMARY KEY(`product_id`, `name`),
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "product_units_factor_ck" CHECK("product_units"."factor" > 0)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text,
	`base_unit` text NOT NULL,
	`barcode` text,
	`min_stock` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	CONSTRAINT "products_kind_ck" CHECK("products"."kind" in ('RETAIL','RAW_MATERIAL','DISH'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_barcode_uq` ON `products` (`barcode`);--> statement-breakpoint
CREATE TABLE `recipes` (
	`dish_id` text NOT NULL,
	`ingredient_id` text NOT NULL,
	`qty` integer NOT NULL,
	PRIMARY KEY(`dish_id`, `ingredient_id`),
	FOREIGN KEY (`dish_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ingredient_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "recipes_qty_ck" CHECK("recipes"."qty" > 0)
);
--> statement-breakpoint
CREATE INDEX `recipes_ingredient_idx` ON `recipes` (`ingredient_id`);--> statement-breakpoint
CREATE TABLE `stock_balances` (
	`product_id` text PRIMARY KEY NOT NULL,
	`qty` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `stock_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`type` text NOT NULL,
	`day` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	`expense_id` text,
	`reverses_id` text,
	`at` text NOT NULL,
	`by` text NOT NULL,
	`by_user_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stock_documents_code_unique` ON `stock_documents` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `stock_documents_reverses_id_unique` ON `stock_documents` (`reverses_id`);--> statement-breakpoint
CREATE INDEX `stock_documents_day_idx` ON `stock_documents` (`day`);