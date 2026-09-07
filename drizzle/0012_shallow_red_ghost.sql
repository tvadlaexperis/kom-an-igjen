CREATE TABLE `org_person_passkey` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`organisasjon_id` text NOT NULL,
	`credential_id` text NOT NULL,
	`public_key` text NOT NULL,
	`counter` integer DEFAULT 0 NOT NULL,
	`enhet_navn` text,
	`opprettet` integer DEFAULT (unixepoch()) NOT NULL,
	`sist_brukt` integer,
	FOREIGN KEY (`person_id`) REFERENCES `personer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organisasjon_id`) REFERENCES `organisasjoner`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `org_person_passkey_credential_id_unique` ON `org_person_passkey` (`credential_id`);--> statement-breakpoint
ALTER TABLE `personer` ADD `er_admin` integer DEFAULT false NOT NULL;