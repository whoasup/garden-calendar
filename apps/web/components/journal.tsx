"use client";
import { usePreferences } from "./preferences";
import { calendarLabel } from "@contracts";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { Check, Droplets, History, Undo2, X } from "lucide-react";
import { addDays, history, plant, logResult, type Plant } from "@contracts";
import { api, reason } from "@/lib/client";
import { Button } from "./ui/button";
import { Modal } from "./picker";
import { formatDay as fallback } from "./editor";
export type Notice = {
  message: string;
  undo?: { url: string; version: number };
};
type Send = (n: Notice) => void;
const route = (p: Plant) => "/plants/" + p.id + "/waterings";
export function Quick({
  p,
  today,
  send,
}: {
  p: Plant;
  today: string;
  send: Send;
}) {
  const t = useTranslations(),
    qc = useQueryClient(),
    [busy, set] = useState(false);
  const done = p.lastWateredOn === today;
  async function water() {
    if (done || busy) return;
    set(true);
    try {
      const v = await api(
        route(p),
        logResult,
        "POST",
        { mode: "today", wateredOn: today },
        p.version,
      );
      send({
        message: v.created
          ? t("water.recorded", { name: p.name })
          : t("water.duplicate"),
        undo: v.created
          ? { url: route(p) + "/" + v.event.id, version: v.plant.version }
          : undefined,
      });
    } catch (e) {
      send({ message: t(reason(e)) });
    } finally {
      await qc.invalidateQueries({ queryKey: ["plants"] });
      set(false);
    }
  }
  return (
    <Button
      disabled={busy || done}
      className="quick"
      onClick={water}
      variant={done ? "outline" : "default"}
      aria-label={
        done ? t("water.done") : t("water.accessible", { name: p.name })
      }
    >
      {done ? <Check /> : <Droplets />}
      {t(busy ? "water.pending" : done ? "water.done" : "water.action")}
    </Button>
  );
}
export function Toast({
  notice,
  send,
}: {
  notice: Notice;
  send: (n?: Notice) => void;
}) {
  const t = useTranslations(),
    qc = useQueryClient(),
    [busy, set] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => send(), 10000);
    return () => clearTimeout(timer);
  }, [notice, send]);
  async function undo() {
    if (!notice.undo || busy) return;
    set(true);
    try {
      await api(
        notice.undo.url,
        plant,
        "DELETE",
        undefined,
        notice.undo.version,
      );
      send({ message: t("water.restored") });
    } catch (e) {
      send({ message: t(reason(e)) });
    } finally {
      await qc.invalidateQueries({ queryKey: ["plants"] });
      set(false);
    }
  }
  return (
    <div className="toast row" role="status">
      <span>{notice.message}</span>
      {notice.undo && (
        <Button disabled={busy} onClick={undo} variant="outline">
          <Undo2 />
          {t("water.undo")}
        </Button>
      )}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => send()}
        aria-label={t("common.close")}
      >
        <X />
      </Button>
    </div>
  );
}
export function Journal({
  p,
  today,
  close,
}: {
  p: Plant;
  today: string;
  close: () => void;
}) {
  const t = useTranslations(),
    l = useLocale(),
    qc = useQueryClient();
  const prefs = usePreferences().data;
  const displayDay = (s: string, l: string) =>
    calendarLabel(s, prefs?.dateFormat) ?? fallback(s, l);
  const [mode, change] = useState<"manual" | "correct" | "undo">(),
    [value, date] = useState(""),
    [error, report] = useState(""),
    [busy, set] = useState(false);
  const { data, isError, refetch } = useQuery({
    queryKey: ["history", p.id],
    queryFn: () => api(route(p), history),
    refetchOnWindowFocus: false,
  });
  const [last, prev] = data?.items || [];
  const min =
    mode === "manual" && last
      ? addDays(last.wateredOn, 1)
      : prev
        ? addDays(prev.wateredOn, 1)
        : "1900-01-01";
  function start(m?: typeof mode) {
    change(m);
    date(m === "correct" ? last.wateredOn : "");
    report("");
  }
  async function save() {
    if (!mode || !data || busy) return;
    if (mode !== "undo" && (!value || value < min || value > today)) {
      report(t("validation.order"));
      return;
    }
    set(true);
    try {
      if (mode === "manual")
        await api(
          route(p),
          logResult,
          "POST",
          { mode, wateredOn: value },
          data.version,
        );
      else
        await api(
          route(p) + "/" + last.id,
          plant,
          mode === "correct" ? "PATCH" : "DELETE",
          mode === "correct" ? { wateredOn: value } : undefined,
          data.version,
        );
      start();
    } catch (e) {
      change(undefined);
      report(t(reason(e)));
    } finally {
      await Promise.all([
        refetch(),
        qc.invalidateQueries({ queryKey: ["plants"] }),
      ]);
      set(false);
    }
  }
  return (
    <Modal title={t("water.history")} close={close}>
      <div className="stack">
        <h3 className="copy">{p.name}</h3>
        {error && <p role="alert">{error}</p>}
        {isError ? (
          <Button onClick={() => refetch()}>{t("common.retry")}</Button>
        ) : !last ? (
          <p>{t("common.loading")}</p>
        ) : (
          <>
            {mode ? (
              <div className="stack">
                {mode === "undo" ? (
                  <>
                    <strong>{t("water.confirm")}</strong>
                    <p>
                      {t("water.preview", {
                        date: displayDay(
                          addDays(prev.wateredOn, p.intervalDays),
                          l,
                        ),
                      })}
                    </p>
                  </>
                ) : (
                  <label>
                    {t(mode === "correct" ? "water.correct" : "water.missed")}
                    <input
                      type="date"
                      min={min}
                      max={today}
                      value={value}
                      onChange={(e) => date(e.target.value)}
                    />
                  </label>
                )}
                <div className="row end">
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => start()}
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button disabled={busy} onClick={save}>
                    {t(mode === "undo" ? "water.undo" : "common.save")}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button
                  variant="outline"
                  disabled={last.wateredOn >= today}
                  onClick={() => start("manual")}
                >
                  {t("water.missed")}
                </Button>
                {last.wateredOn >= today && <p>{t("water.noDates")}</p>}
                <div className="row wrap">
                  <Button onClick={() => start("correct")}>
                    {t("water.correct")}
                  </Button>
                  {prev ? (
                    <Button variant="ghost" onClick={() => start("undo")}>
                      <Undo2 />
                      {t("water.undo")}
                    </Button>
                  ) : (
                    <p>{t("errors.LAST_REQUIRED")}</p>
                  )}
                </div>
              </>
            )}
            {data?.items.map((entry) => (
              <div key={entry.id} className="row">
                <History />
                <time dateTime={entry.wateredOn}>
                  {displayDay(entry.wateredOn, l)}
                </time>
              </div>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
