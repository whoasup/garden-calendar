import { z } from "zod";
export const Health = z.strictObject({ ok: z.boolean() });
export const tokenName = (secure: boolean) =>
  secure ? "__Host-plant_session" : "plant_dev";
export const username = z.string().regex(/^[a-z0-9._-]{3,64}$/);
export const credentials = z.strictObject({
  remember: z.boolean().optional(),
  code: z.string().trim().max(40).optional(),
  login: username,
  password: z.string().min(1).max(128),
});
export const clock = z.object({
  today: z.iso.date(),
  nextMidnight: z.iso.datetime(),
  serverNow: z.iso.datetime(),
  timeZone: z.string().min(1),
});
export const session = clock.extend({
  login: username,
  expiresAt: z.iso.datetime(),
});
export type Session = z.infer<typeof session>;
export function safeTarget(target?: string) {
  if (target === "/admin" || target === "/security" || target === "/profile")
    return target;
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
export const iso = z.iso.date().refine((d) => d >= "1900-01-01");
export const statuses = ["all", "overdue", "today", "upcoming"] as const;
export type Filter = (typeof statuses)[number];
const plain = (max: number) =>
  z.string().refine((s) => Array.from(s).length <= max && !s.includes("\0"));
export const fields = z.strictObject({
  name: plantName,
  description: plain(2000),
  icon,
  intervalDays: z.number().int().min(1).max(365),
});
export const edit = fields.extend({ careNotes: plain(10000).optional() });
export const create = fields.extend({
  speciesKey: speciesKey.nullish(),
  lastWateredOn: iso,
});
export const plant = fields.extend({
  id: z.uuid(),
  speciesKey: speciesKey.nullable(),
  lastWateredOn: iso,
  nextDueOn: iso,
  deltaDays: z.int(),
  version: z.int().positive(),
  status: z.enum(["overdue", "today", "upcoming"]),
});
export const detail = plant.extend({ careNotes: plain(10000) });
export const list = clock.extend({
  items: z.array(plant),
  counts: z.record(z.enum(statuses), z.int().nonnegative()),
});
export type Plant = z.infer<typeof plant>;
export type Details = z.infer<typeof detail>;
export function addDays(date: string, days: number) {
  if (
    !iso.safeParse(date).success ||
    !(days >= 1 && days <= 365 && Number.isInteger(days))
  )
    return "";
  return new Date(Date.parse(date) + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
export const correction = z.strictObject({ wateredOn: iso });
export const logInput = correction.extend({
  mode: z.enum(["today", "manual"]),
});
export const wateringEvent = z.strictObject({
  id: z.uuid(),
  wateredOn: iso,
  createdAt: z.iso.datetime(),
});
export const history = z.strictObject({
  items: z.array(wateringEvent).min(1),
  version: z.int().positive(),
});
export const logResult = z.strictObject({
  plant,
  event: wateringEvent,
  created: z.boolean(),
});

export const registration = z.enum(["invite", "admin", "open", "approval"]);
export const signup = z.strictObject({
  login: username,
  password: z.string().min(15).max(128),
  token: z.hex().length(64).optional(),
});
export const setup = signup.extend({
  token: z.hex().length(64),
  name: z.string().trim().min(1).max(80),
  locale: z.enum(["en", "ru"]),
  timeZone: z
    .string()
    .refine(
      (v) => Intl.supportedValuesOf("timeZone").includes(v) || v === "UTC",
    ),
  mode: registration,
});
export const admission = z.strictObject({
  mode: registration.or(z.literal("setup")),
});
export const accountResult = z.strictObject({
  status: z.enum(["created", "pending"]),
});
export const accountDecision = z.strictObject({
  login: username,
  action: z.enum([
    "approve",
    "reject",
    "block",
    "unblock",
    "grant",
    "revoke",
    "terminate",
  ]),
});
export const adminCreate = signup.omit({ token: true });

export const deviceList = z.strictObject({
  enabled: z.boolean(),
  available: z.boolean(),
  remaining: z.number().int(),
  devices: z.array(
    z.strictObject({
      id: z.uuid(),
      current: z.boolean(),
      agent: z.string(),
      createdAt: z.iso.datetime(),
      lastSeen: z.iso.datetime(),
      expiresAt: z.iso.datetime(),
    }),
  ),
});
export const factorRequest = z.strictObject({
  action: z.enum(["start", "confirm", "rotate", "disable"]),
  password: z.string().min(1).max(128),
  code: z.string().trim().max(40).optional(),
});
export const enrollment = z.strictObject({
  uri: z.string().startsWith("otpauth://"),
  secret: z.string(),
});
export const backupCodes = z.strictObject({
  codes: z.array(z.string()).length(10),
});
export const passwordReset = z.strictObject({
  token: z.hex().length(64),
  password: z.string().min(15).max(128),
});

export const profileSettings = z.strictObject({
  displayName: z.string().trim().max(64),
  bio: z.string().trim().max(320),
  discoverable: z.boolean(),
  showName: z.boolean(),
  showBio: z.boolean(),
  showJoined: z.boolean(),
});
export const profile = z.strictObject({
  admin: z.boolean(),
  login: username,
  joined: z.iso.datetime(),
  settings: profileSettings,
});
export const visibleProfile = z.strictObject({
  login: username,
  displayName: z.string().optional(),
  bio: z.string().optional(),
  joined: z.iso.datetime().optional(),
});
export function previewProfile({
  login,
  joined,
  settings: s,
}: z.infer<typeof profile>) {
  return visibleProfile.parse({
    login,
    ...(s.showName && s.displayName ? { displayName: s.displayName } : {}),
    ...(s.showBio && s.bio ? { bio: s.bio } : {}),
    ...(s.showJoined ? { joined } : {}),
  });
}

export const preferences = z
  .strictObject({
    locale: setup.shape.locale,
    theme: z.enum(["latte", "mocha", "system"]),
    timeZone: setup.shape.timeZone,
    dateFormat: z.enum(["local", "iso", "dmy", "mdy"]),
    hourCycle: z.enum(["h12", "h23"]),
    weekStart: z.enum(["mon", "sun", "sat"]),
  })
  .partial();
export type Preferences = z.infer<typeof preferences>;
export function calendarLabel(iso: string, format: Preferences["dateFormat"]) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  if (format === "iso") return iso.slice(0, 10);
  if (format === "dmy") return [day, month, year].join(".");
  if (format === "mdy") return [month, day, year].join("/");
}
export const serverSettings = setup
  .pick({ name: true, timeZone: true })
  .extend({ accountLimit: z.int().positive().max(2147483647).nullable() });
export const adminOverview = z.strictObject({
  settings: serverSettings,
  mode: registration,
  accounts: z.array(
    z.strictObject({
      login: username,
      admin: z.boolean(),
      state: z.enum(["active", "blocked", "pending"]),
    }),
  ),
  invites: z.array(z.strictObject({ id: z.uuid(), expires: z.iso.datetime() })),
  audit: z.array(
    z.strictObject({
      actor: username.nullable(),
      target: username.nullable(),
      action: z.string(),
      at: z.iso.datetime(),
    }),
  ),
});
export const invitation = z.strictObject({ token: z.hex().length(64) });

export const mailState = z.enum(["disabled", "invalid", "configured"]);
export const mailCheck = z.strictObject({
  status: z.enum(["disabled", "invalid", "verified", "authFailed", "failed"]),
});
export const diagnostics = z.strictObject({
  version: z.string(),
  uptimeSeconds: z.number().int().nonnegative(),
  rssBytes: z.number().nonnegative(),
  databaseBytes: z.number().nonnegative(),
  queryMs: z.number().nonnegative(),
  storage: z
    .strictObject({
      total: z.number().positive(),
      available: z.number().nonnegative(),
    })
    .nullable(),
  active: z.number().nonnegative(),
  blocked: z.number().nonnegative(),
  pending: z.number().nonnegative(),
  smtp: mailState,
  checkedAt: z.iso.datetime(),
});

export const exportStatus = z
  .strictObject({
    id: z.uuid(),
    status: z.enum(["pending", "ready"]),
    expiresAt: z.iso.datetime().nullable(),
  })
  .nullable();
