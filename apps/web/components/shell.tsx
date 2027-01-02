"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  UserRound,
  Sprout,
  Globe2,
  Moon,
  Sun,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import { usePreferences } from "./preferences";
import { Logout } from "./login";
import { Button } from "./ui/button";
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false, networkMode: "always" },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
function remember(k: string, v: string) {
  document.cookie = `${k}=${v}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}
export function Header({
  privatePage = false,
  login = false,
}: {
  privatePage?: boolean;
  login?: boolean;
}) {
  const t = useTranslations(),
    l = useLocale(),
    path = usePathname(),
    other = l === "en" ? "ru" : "en";
  const [dark, setDark] = useState(false);
  const [ready, mount] = useState(false);
  useEffect(() => mount(true), []);
  useEffect(
    () => setDark(document.documentElement.dataset.theme === "mocha"),
    [],
  );
  const { data: prefs, refetch, save } = usePreferences(privatePage);
  useEffect(() => {
    if (!privatePage) return;
    const sync = () => {
      if (!document.hidden) void refetch();
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    const timer = setInterval(sync, 60000);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
      clearInterval(timer);
    };
  }, [privatePage, refetch]);
  useEffect(() => {
    if (!privatePage || !prefs) return;
    const media = matchMedia("(prefers-color-scheme:dark)");
    const apply = () => {
      if (!prefs.theme) return;
      const theme =
        prefs.theme === "system"
          ? media.matches
            ? "mocha"
            : "latte"
          : prefs.theme;
      remember("plant_theme", prefs.theme);
      document.documentElement.dataset.theme = theme;
      setDark(theme === "mocha");
    };
    apply();
    media.addEventListener("change", apply);
    if (prefs.locale) {
      remember("plant_locale", prefs.locale);
      if (
        prefs.locale !== l &&
        !document.querySelector(
          '[data-dirty="true"],.backup-grid,#totp-secret,#security-password',
        )
      ) {
        const url = new URL(location.href);
        url.pathname = url.pathname.replace(/^\/(en|ru)/, "/" + prefs.locale);
        location.replace(url);
      }
    }
    return () => media.removeEventListener("change", apply);
  }, [prefs, l, privatePage]);
  async function toggle() {
    const theme = dark ? "latte" : "mocha";
    if (privatePage) {
      try {
        await save({ theme });
      } catch {
        alert(t("prefs.error"));
        return;
      }
    }
    document.documentElement.dataset.theme = theme;
    remember("plant_theme", theme);
    setDark(!dark);
  }
  async function language() {
    if (
      document.querySelector('[data-dirty="true"]') &&
      !confirm(t("common.discard"))
    )
      return;
    const url = new URL(location.href);
    url.pathname = url.pathname.replace(/^\/(en|ru)/, "/" + other);
    for (const k of Array.from(url.searchParams.keys()))
      if (!["returnTo", "q", "status", "add", "history"].includes(k))
        url.searchParams.delete(k);
    if (privatePage) {
      try {
        await save({ locale: other });
      } catch {
        alert(t("prefs.error"));
        return;
      }
    }
    remember("plant_locale", other);
    location.assign(url);
  }
  return (
    <header className="nav">
      <a href={"/" + l + (privatePage ? "/dashboard" : "")} className="brand">
        <span className="mark">
          <Sprout />
        </span>
        Garden Calendar
      </a>
      {privatePage && (
        <nav className="nav-links">
          {(["dashboard", "wiki", "profile", "security"] as const).map((k) => (
            <a
              key={k}
              href={"/" + l + "/" + k}
              className="nav-link"
              aria-current={
                path.startsWith("/" + l + "/" + k) ? "page" : undefined
              }
            >
              {k === "wiki" ? (
                <BookOpen />
              ) : k === "profile" ? (
                <UserRound />
              ) : k === "security" ? (
                <ShieldCheck />
              ) : (
                <LayoutGrid />
              )}
              {t("nav." + k)}
            </a>
          ))}
        </nav>
      )}
      <div className="tools">
        <button
          className="switcher"
          disabled={!ready}
          aria-label={t("garden.toggle") + " · " + other.toUpperCase()}
          onClick={language}
        >
          <Globe2 />
          {other.toUpperCase()}
        </button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          disabled={!ready}
          aria-label={t("garden.theme", { theme: dark ? "Latte" : "Mocha" })}
        >
          {dark ? <Sun /> : <Moon />}
        </Button>
        {privatePage && <Logout />}
        {!privatePage && !login && (
          <Button asChild variant="outline" className="loginLink">
            <a href={"/" + l + "/login"}>{t("nav.login")}</a>
          </Button>
        )}
      </div>
    </header>
  );
}
export { NextIntlClientProvider } from "next-intl";
