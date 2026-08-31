CREATE TABLE `arrangement_sporsmal` (
	`id` text PRIMARY KEY NOT NULL,
	`arrangement_id` text NOT NULL,
	`tekst` text NOT NULL,
	`rekkefolge` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`arrangement_id`) REFERENCES `arrangementer`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sporsmal_svar` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`sporsmal_id` text NOT NULL,
	`svar` integer NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sporsmal_id`) REFERENCES `arrangement_sporsmal`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sporsmal_svar_person_sporsmal_idx` ON `sporsmal_svar` (`person_id`,`sporsmal_id`);