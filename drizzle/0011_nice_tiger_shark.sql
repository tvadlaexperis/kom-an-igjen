CREATE TABLE `internal_passkey` (
	`id` text PRIMARY KEY NOT NULL,
	`epost` text NOT NULL,
	`credential_id` text NOT NULL,
	`public_key` text NOT NULL,
	`counter` integer DEFAULT 0 NOT NULL,
	`enhet_navn` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	`sist_brukt` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `internal_passkey_credential_id_unique` ON `internal_passkey` (`credential_id`);