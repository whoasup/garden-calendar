import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { tokenName, session, safeTarget } from "@contracts";
import { z } from "zod";
import { translator } from "./locale";
const base =
  process.env.INTERNAL_API_BASE_URL || "http://127.0.0.1:3001/api/v1";
export async function read<T>(url: string, schema: z.ZodType<T>) {
  if (!/^http:\/\/(?:api|127\.0\.0\.1|localhost):3001\/api\/v1$/.test(base))
    throw Error("Invalid INTERNAL_API_BASE_URL");
  const jar = await cookies(),
    name = tokenName(
      process.env.NODE_ENV === "production" &&
        process.env.APP_ORIGIN?.startsWith("https:") === true,
    ),
    token = jar.get(name)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const r = await fetch(base + url, {
    headers: { cookie: name + "=" + token },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  if (r.status === 401) return null;
  if (r.status === 404) notFound();
  if (!r.ok) throw Error("API unavailable");
  return schema.parse(await r.json());
}
export async function check(locale: string, target?: string, guest = false) {
  if (!["en", "ru"].includes(locale)) notFound();
  const owner = await read("/auth/session", session);
  const dest = safeTarget(target);
  if (owner && guest) redirect("/" + locale + dest);
  if (!owner && !guest)
    redirect("/" + locale + "/login?returnTo=" + encodeURIComponent(dest));
  return owner!;
}
export function privateMeta(
  locale: string,
  key:
    | "nav.admin"
    | "nav.profile"
    | "nav.security"
    | "nav.dashboard"
    | "nav.wiki"
    | "nav.login",
) {
  return {
    robots: { index: false, follow: false },
    title: translator(locale)(key) + " · Garden Calendar",
  };
}
