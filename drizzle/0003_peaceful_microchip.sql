ALTER TABLE `arrangement_svar` ADD `kjoring` text;--> statement-breakpoint
ALTER TABLE `arrangement_svar` ADD `kjoring_plasser` integer;--> statement-breakpoint
ALTER TABLE `arrangementer` ADD `spor_om_kjoring` integer DEFAULT false NOT NULL;