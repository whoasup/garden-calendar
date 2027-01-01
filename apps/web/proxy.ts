import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  const url = new URL(
    req.nextUrl.pathname,
    process.env.APP_ORIGIN || req.nextUrl.origin,
  );
  url.search = req.nextUrl.search;
  const first = url.pathname.split("/")[1];
  if (!["", "login", "dashboard", "wiki"].includes(first))
    return NextResponse.next();
  const pref = req.cookies.get("plant_locale")?.value;
  const locales = (req.headers.get("accept-language") || "")
    .split(",")
    .map((x) => x.trim().split(/;\s*q=/))
    .map(([key, q]) => ({
      key: key.toLowerCase().split("-")[0],
      q: Number(q ?? 1),
    }))
    .filter((v) => v.q > 0 && ["ru", "en"].includes(v.key))
    .sort((a, b) => b.q - a.q);
  const locale =
    pref === "ru" || pref === "en" ? pref : locales[0]?.key || "en";
  url.pathname = "/" + locale + (url.pathname === "/" ? "" : url.pathname);
  const res = NextResponse.redirect(url);
  res.headers.set("cache-control", "private, no-store");
  return res;
}
export const config = {
  matcher: [
    "/",
    "/login",
    "/profile",
    "/admin",
    "/security",
    "/dashboard",
    "/wiki/:path*",
  ],
};
