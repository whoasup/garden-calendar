"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { preferences, calendarLabel, type Preferences } from "@contracts";
import { api } from "@/lib/client";
import { Button } from "./ui/button";
const queryKey = ["preferences"];
export function usePreferences(enabled = true) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) =>
      api("/preferences", preferences, "GET", undefined, undefined, signal),
    staleTime: 10000,
    refetchOnWindowFocus: false,
  });
  async function save(patch: Preferences) {
    await client.cancelQueries({ queryKey });
    const next = await api("/preferences", preferences, "PATCH", patch);
    await client.cancelQueries({ queryKey });
    client.setQueryData(queryKey, next);
  }
  return { ...query, save };
}
export function personalTime(date: Date, l: string, p: Preferences) {
  const timeZone = p.timeZone;
  const iso = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return (
    (calendarLabel(iso, p.dateFormat) ??
      new Intl.DateTimeFormat(l, { timeZone, dateStyle: "medium" }).format(
        date,
      )) +
    " · " +
    new Intl.DateTimeFormat(l, {
      timeZone,
      hourCycle: p.hourCycle,
      timeStyle: "short",
    }).format(date)
  );
}
export function PreferencesPanel() {
  const { data, save, isError, refetch } = usePreferences();
  const l = useLocale(),
    t = useTranslations("prefs");
  const [draft, set] = useState<Preferences>({}),
    [busy, wait] = useState(false),
    [status, report] = useState("");
  const dirty = Object.keys(draft).length > 0;
  if (!data)
    return isError ? (
      <Button onClick={() => refetch()}>{t("retry")}</Button>
    ) : null;
  const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")];
  const defaults = {
    locale: l,
    theme:
      document.cookie.match(/(?:^|; )plant_theme=(latte|mocha)/)?.[1] ||
      "system",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    dateFormat: "local",
    weekStart: l === "ru" ? "mon" : "sun",
    hourCycle: l === "ru" ? "h23" : "h12",
  };
  const values = { ...defaults, ...data, ...draft } as Required<Preferences>;
  if (!zones.includes(values.timeZone)) zones.push(values.timeZone);
  const options = {
    locale: ["en", "ru"],
    theme: ["system", "latte", "mocha"],
    timeZone: zones,
    weekStart: ["mon", "sun", "sat"],
    dateFormat: ["local", "iso", "dmy", "mdy"],
    hourCycle: ["h23", "h12"],
  };
  const sample = new Date("2026-03-18T22:05:00Z");
  return (
    <form
      className="panel stack"
      data-dirty={dirty}
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          await save(values);
          set({});
          report(t("saved"));
        } catch {
          report(t("error"));
        } finally {
          wait(false);
        }
      }}
    >
      <div className="row">
        <SlidersHorizontal />
        <h2>{t("title")}</h2>
      </div>
      <p>{t("hint")}</p>
      <div className="prefs-grid">
        {(Object.keys(options) as (keyof Preferences)[]).map((key) => (
          <label key={key}>
            {t(key)}
            <select
              disabled={busy}
              id={"pref-" + key}
              value={values[key]}
              onChange={(e) => {
                report("");
                set({ ...draft, [key]: e.target.value });
              }}
            >
              {options[key].map((v) => (
                <option key={v} value={v}>
                  {key === "timeZone" ? v.replaceAll("_", " ") : t(v)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <small>
        {t("example")} · {personalTime(sample, values.locale, values)}
      </small>
      <div className="row">
        <Button id="save-prefs" disabled={busy} type="submit">
          {t("save")}
        </Button>
        <span role="status">{status}</span>
      </div>
    </form>
  );
}
