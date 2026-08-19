CREATE TABLE `aktivitetsforslag` (
	`id` text PRIMARY KEY NOT NULL,
	`organisasjon_id` text NOT NULL,
	`tekst` text NOT NULL,
	`ip` text,
	`brukt` integer DEFAULT false NOT NULL,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`organisasjon_id`) REFERENCES `organisasjoner`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `arrangement_svar` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`arrangement_id` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`arrangement_id`) REFERENCES `arrangementer`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `arrangement_svar_person_arrangement_idx` ON `arrangement_svar` (`person_id`,`arrangement_id`);--> statement-breakpoint
CREATE TABLE `forbedringsforslag` (
	`id` text PRIMARY KEY NOT NULL,
	`tekst` text NOT NULL,
	`status` text DEFAULT 'ny' NOT NULL,
	`ip` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	`oppdatert` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `hendelseslogg` (
	`id` text PRIMARY KEY NOT NULL,
	`tjeneste` text NOT NULL,
	`melding` text NOT NULL,
	`detaljer` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tjenestestatus` (
	`tjeneste` text PRIMARY KEY NOT NULL,
	`oppe` integer NOT NULL,
	`sjekket_tid` integer NOT NULL,
	`detaljer` text
);
--> statement-breakpoint
ALTER TABLE `arrangementer` ADD `infotekst` text;--> statement-breakpoint
ALTER TABLE `arrangementer` ADD `allergener` text;--> statement-breakpoint
ALTER TABLE `delarrangementer` ADD `matservering` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `delarrangementer` ADD `mat_type` text;