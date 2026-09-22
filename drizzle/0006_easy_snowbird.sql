CREATE TABLE `arrangement_grupper` (
	`id` text PRIMARY KEY NOT NULL,
	`arrangement_id` text NOT NULL,
	`gruppe_id` text NOT NULL,
	FOREIGN KEY (`arrangement_id`) REFERENCES `arrangementer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`gruppe_id`) REFERENCES `grupper`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `arrangement_grupper_idx` ON `arrangement_grupper` (`arrangement_id`,`gruppe_id`);--> statement-breakpoint
CREATE TABLE `grupper` (
	`id` text PRIMARY KEY NOT NULL,
	`organisasjon_id` text NOT NULL,
	`navn` text NOT NULL,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`organisasjon_id`) REFERENCES `organisasjoner`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `person_grupper` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`gruppe_id` text NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`gruppe_id`) REFERENCES `grupper`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `person_grupper_idx` ON `person_grupper` (`person_id`,`gruppe_id`);