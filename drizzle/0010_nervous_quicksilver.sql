CREATE TABLE `anmeldelser` (
	`id` text PRIMARY KEY NOT NULL,
	`stjerner` integer NOT NULL,
	`avsender` text,
	`tekst` text NOT NULL,
	`anbefaler` integer NOT NULL,
	`ip` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL
);
