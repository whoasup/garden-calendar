import { z } from "zod";
export const Health = z.strictObject({ ok: z.boolean() });
export const tokenName = (secure: boolean) =>
  secure ? "__Host-plant_session" : "plant_dev";
export const username = z.string().regex(/^[a-z0-9._-]{3,64}$/);
export const credentials = z.strictObject({
  login: username,
  password: z.string().min(1).max(128),
});
export const clock = z.object({
  today: z.iso.date(),
  nextMidnight: z.iso.datetime(),
  serverNow: z.iso.datetime(),
  timeZone: z.literal("Europe/Moscow"),
});
export const session = clock.extend({
  login: username,
  expiresAt: z.iso.datetime(),
});
export type Session = z.infer<typeof session>;
export function safeTarget(target?: string) {
  if (target === "/wiki") return target;
  const found = target?.match(/^\/wiki\/([^/]+)(\/edit)?$/);
  return target && found && z.uuid().safeParse(found[1]).success
    ? target
    : "/dashboard";
}
export const icons = [
  "leaf",
  "sprout",
  "flower",
  "flower-2",
  "tree-pine",
  "tree-deciduous",
  "trees",
  "clover",
] as const;
export const icon = z.enum(icons);
const short = z
  .string()
  .trim()
  .normalize("NFC")
  .refine((s) => Array.from(s).length <= 80 && !s.includes("\0"));
export const query = short.default("");
export const plantName = short.refine((s) => s.length > 0);
export const speciesKey = z.string().regex(/^[a-z0-9-]{1,80}$/);
export const directory = z.strictObject({
  items: z.array(
    z.strictObject({
      key: speciesKey,
      latinName: z.string(),
      names: z.strictObject({ en: plantName, ru: plantName }),
      icon,
    }),
  ),
});
export type Species = z.infer<typeof directory>["items"][number];
