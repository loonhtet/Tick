import { z } from "zod";

export const autoArchiveSettingsSchema = z.object({
  enabled: z.boolean(),
  hours: z.number().int().min(1).max(8760),
}).strict();

export type AutoArchiveSettings = z.infer<typeof autoArchiveSettingsSchema>;

export const AUTO_ARCHIVE_HOURS = [6, 12, 24] as const;
export const DEFAULT_AUTO_ARCHIVE_SETTINGS: AutoArchiveSettings = { enabled: true, hours: 12 };

export const autoArchiveSettingsUpdateSchema = autoArchiveSettingsSchema.extend({
  hours: z.union([z.literal(6), z.literal(12), z.literal(24)]),
});
