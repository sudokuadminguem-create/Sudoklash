ALTER TABLE `private_room_players` ADD `solved` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `private_room_players` ADD `mistakes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `private_room_players` ADD `last_mistake` text;