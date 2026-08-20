CREATE TABLE `intern_nyheter` (
	`id` text PRIMARY KEY NOT NULL,
	`tittel` text NOT NULL,
	`tekst` text NOT NULL,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `manedens_ansatt` (
	`id` text PRIMARY KEY NOT NULL,
	`navn` text NOT NULL,
	`begrunnelse` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `presse_innhold` (
	`id` text PRIMARY KEY NOT NULL,
	`tekst` text NOT NULL,
	`oppdatert` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `forbedringsforslag` ADD `eier` text;