CREATE TABLE `arrangementer` (
	`id` text PRIMARY KEY NOT NULL,
	`organisasjon_id` text NOT NULL,
	`kortkode` text NOT NULL,
	`tittel` text NOT NULL,
	`tidspunkt` integer NOT NULL,
	`slutt_tidspunkt` integer,
	`sted_navn` text NOT NULL,
	`sted_lat` real,
	`sted_lng` real,
	`admin_passord_hash` text NOT NULL,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`organisasjon_id`) REFERENCES `organisasjoner`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `arrangementer_kortkode_unique` ON `arrangementer` (`kortkode`);--> statement-breakpoint
CREATE TABLE `delarrangementer` (
	`id` text PRIMARY KEY NOT NULL,
	`arrangement_id` text NOT NULL,
	`navn` text NOT NULL,
	`tidspunkt` integer NOT NULL,
	`slutt_tidspunkt` integer,
	`sted_navn` text,
	`sted_lat` real,
	`sted_lng` real,
	FOREIGN KEY (`arrangement_id`) REFERENCES `arrangementer`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `organisasjoner` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`navn` text NOT NULL,
	`admin_passord_hash` text NOT NULL,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organisasjoner_slug_unique` ON `organisasjoner` (`slug`);--> statement-breakpoint
CREATE TABLE `personer` (
	`id` text PRIMARY KEY NOT NULL,
	`organisasjon_id` text NOT NULL,
	`navn` text NOT NULL,
	`epost` text,
	`telefon` text,
	`allergier` text DEFAULT '[]' NOT NULL,
	`verified` integer DEFAULT true NOT NULL,
	`kommentar` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	`sist_oppdatert` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`organisasjon_id`) REFERENCES `organisasjoner`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `personer_organisasjon_epost_idx` ON `personer` (`organisasjon_id`,`epost`);--> statement-breakpoint
CREATE TABLE `svar` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`delarrangement_id` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`delarrangement_id`) REFERENCES `delarrangementer`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `svar_person_delarrangement_idx` ON `svar` (`person_id`,`delarrangement_id`);