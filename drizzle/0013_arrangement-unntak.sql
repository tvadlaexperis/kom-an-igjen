CREATE TABLE `arrangement_unntak` (
	`id` text PRIMARY KEY NOT NULL,
	`arrangement_id` text NOT NULL,
	`person_id` text NOT NULL,
	FOREIGN KEY (`arrangement_id`) REFERENCES `arrangementer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `arrangement_unntak_idx` ON `arrangement_unntak` (`arrangement_id`,`person_id`);