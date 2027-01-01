"use client";
import { usePreferences } from "./preferences";
import { calendarLabel } from "@contracts";
import { useState, useEffect, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, Check } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  create,
  edit,
  plant,
  detail,
  icons,
  addDays,
  type Plant,
  type Details,
  type Species,
} from "@contracts";
import { Button } from "./ui/button";
import { Picker, images } from "./picker";
import { api, ApiError, reason } from "@/lib/client";
export const formatDay = (s: string, l: string) =>
  new Intl.DateTimeFormat(l === "ru" ? "ru-RU" : "en-US", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(s));
export function Editor({
  item,
  today,
  zone,
  initial = "",
  wiki = false,
  finish,
  cancel,
}: {
  item?: Plant | Details;
  today: string;
  zone: string;
  initial?: string;
  wiki?: boolean;
  finish?: (p: Plant) => void;
  cancel?: () => void;
}) {
  const prefs = usePreferences().data;
  const displayDay = (s: string, l: string) =>
    calendarLabel(s, prefs?.dateFormat) ?? formatDay(s, l);
  const l = useLocale(),
    t = useTranslations(),
    qc = useQueryClient();
  const [ready, mount] = useState(false),
    [step, choose] = useState(!item),
    [species, select] = useState(item?.speciesKey ?? null);
  const [name, setName] = useState(item?.name ?? initial),
    [icon, setIcon] = useState<Species["icon"]>(item?.icon ?? "leaf");
  const [description, describe] = useState(item?.description ?? ""),
    [interval, period] = useState(String(item?.intervalDays ?? "")),
    [last, date] = useState(item?.lastWateredOn ?? "");
  const [notes, note] = useState(
    item && "careNotes" in item ? item.careNotes : "",
  );
  const [error, report] = useState(""),
    [bad, invalid] = useState(""),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false);
  const [version, rev] = useState(item?.version),
    [other, compare] = useState<Details>();
  const back = "/" + l + "/wiki/" + item?.id;
  const next = addDays(last, Number(interval));
  useEffect(() => mount(true), []);
  function pick(text: string, entry?: Species) {
    if (dirty && !confirm(t("common.replace"))) return;
    setName(text);
    setIcon(entry?.icon ?? "leaf");
    select(entry?.key ?? null);
    choose(false);
    mark(true);
  }
  function dismiss() {
    if (dirty && !confirm(t("common.discard"))) return;
    if (cancel) cancel();
    else location.assign(back);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    report("");
    invalid("");
    const shared = { name, icon, description, intervalDays: Number(interval) };
    const data = item
      ? { ...shared, ...(wiki ? { careNotes: notes } : {}) }
      : { ...shared, speciesKey: species, lastWateredOn: last };
    const ok = (item ? edit : create).safeParse(data);
    if (!ok.success || last > today) {
      const key = ok.success
        ? "lastWateredOn"
        : String(ok.error.issues[0].path[0]);
      invalid(key);
      report(
        t(
          "validation." +
            (
              {
                name: "name",
                intervalDays: "interval",
                description: "description",
                lastWateredOn: "date",
                careNotes: "notes",
              } as Record<string, string>
            )[key],
        ),
      );
      document.getElementById(key)?.focus();
      return;
    }
    wait(true);
    try {
      const saved = item
        ? await api("/plants/" + item.id, detail, "PATCH", data, version)
        : await api("/plants", plant, "POST", data);
      mark(false);
      await qc.invalidateQueries({ queryKey: ["plants"] });
      if (finish) finish(saved);
      else location.replace(back);
    } catch (err) {
      report(t(err instanceof ApiError ? reason(err) : "errors.unknownWrite"));
      if (item && err instanceof ApiError && err.status === 409) {
        try {
          compare(await api("/plants/" + item.id, detail));
        } catch {
          report(t("errors.NOT_FOUND"));
        }
      }
      if (!(err instanceof ApiError))
        void qc.invalidateQueries({ queryKey: ["plants"] });
    } finally {
      wait(false);
    }
  }
  if (step) return <Picker initial={name} select={pick} />;
  return (
    <form
      className="stack"
      onSubmit={submit}
      noValidate
      data-dirty={dirty}
      onChange={() => mark(true)}
    >
      {!item && (
        <Button
          variant="ghost"
          className="self-start"
          type="button"
          onClick={() => choose(true)}
        >
          <ChevronLeft />
          {t("plants.selectSpecies")}
        </Button>
      )}
      <div>
        <label htmlFor="name">{t("plants.name")}</label>
        <input
          disabled={!ready || busy}
          required
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={bad === "name"}
        />
      </div>
      <fieldset disabled={!ready || busy}>
        <legend className="label">{t("plants.icon")}</legend>
        <div className="icons">
          {images.map((Image, i) => (
            <button
              type="button"
              key={i}
              aria-label={t(
                "icons." +
                  [
                    "leaf",
                    "sprout",
                    "flower",
                    "flower2",
                    "treePine",
                    "treeDeciduous",
                    "trees",
                    "clover",
                  ][i],
              )}
              aria-pressed={icons[i] === icon}
              onClick={() => {
                setIcon(icons[i]);
                mark(true);
              }}
            >
              <Image />
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="description">
          {t("plants.description")} · {Array.from(description).length}/2000
        </label>
        <textarea
          disabled={!ready || busy}
          rows={2}
          id="description"
          value={description}
          onChange={(e) => describe(e.target.value)}
          aria-invalid={bad === "description"}
        />
      </div>
      <div>
        <label htmlFor="intervalDays">{t("plants.interval")}</label>
        <input
          disabled={!ready || busy}
          id="intervalDays"
          required
          inputMode="numeric"
          type="number"
          min="1"
          max="365"
          step="1"
          value={interval}
          onChange={(e) => period(e.target.value)}
          aria-invalid={bad === "intervalDays"}
        />
      </div>
      <div>
        <label htmlFor="lastWateredOn">
          {t("plants.last")} ·{" "}
          {zone === "Europe/Moscow" ? t("common.moscow") : zone}
        </label>
        <div className="row">
          <input
            disabled={!ready || busy}
            type="date"
            required
            readOnly={!!item}
            id="lastWateredOn"
            min="1900-01-01"
            max={today}
            value={last}
            onChange={(e) => date(e.target.value)}
            aria-invalid={bad === "lastWateredOn"}
          />
          {!item ? (
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                date(today);
                mark(true);
              }}
            >
              {t("common.today")}
            </Button>
          ) : (
            <a
              className="textlink"
              href={"/" + l + "/dashboard?history=" + item.id}
              onClick={(e) => {
                if (dirty && !confirm(t("common.discard"))) e.preventDefault();
              }}
            >
              {t("water.correct")}
            </a>
          )}
        </div>
      </div>
      {next && (
        <p className="hint">
          {t("plants.next")} · {displayDay(next, l)}
        </p>
      )}
      {wiki && (
        <div>
          <label htmlFor="careNotes">
            {t("wiki.notes")} · {Array.from(notes).length}/10000
          </label>
          <textarea
            disabled={!ready || busy}
            rows={6}
            id="careNotes"
            value={notes}
            onChange={(e) => note(e.target.value)}
            aria-invalid={bad === "careNotes"}
          />
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {other && (
        <aside className="stack">
          <b>{t("wiki.current")}</b>
          <p className="copy">
            {[
              other.name,
              other.icon,
              other.description,
              other.intervalDays,
              other.lastWateredOn,
              other.careNotes,
            ].join(" · ")}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => location.reload()}
          >
            {t("wiki.reload")}
          </Button>
          <Button
            type="button"
            onClick={() => {
              rev(other.version);
              compare(undefined);
              report("");
            }}
          >
            {t("common.keepEditing")}
          </Button>
        </aside>
      )}
      <noscript>{t("wiki.enableScripts")}</noscript>
      <div className="row end">
        <Button type="button" variant="ghost" disabled={busy} onClick={dismiss}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={!ready || busy || !!other}>
          <Check />
          {t(busy ? "common.saving" : "common.save")}
        </Button>
      </div>
    </form>
  );
}
