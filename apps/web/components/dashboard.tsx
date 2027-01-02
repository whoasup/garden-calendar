"use client";
import { usePreferences } from "./preferences";
import { calendarLabel } from "@contracts";
import { useState, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Plus,
  X,
  Pencil,
  Trash2,
  History,
  Layers,
  TriangleAlert,
  Droplets,
  CalendarDays,
  RotateCcw,
} from "lucide-react";
import { z } from "zod";
import { statuses, type Filter, type Plant, list, detail } from "@contracts";
import { Button } from "./ui/button";
import { Modal, Avatar, useDebounce } from "./picker";
import { Editor, formatDay as fallback } from "./editor";
import { Quick, Toast, Journal, type Notice } from "./journal";
import { api, reason } from "@/lib/client";
import { Botanical } from "./botanical";
import { Status } from "./status";
type Dialog = { kind: "add" } | { kind: "edit" | "delete"; item: Plant };
export function Collection({ today, zone }: { today: string; zone: string }) {
  const t = useTranslations(),
    l = useLocale(),
    params = useSearchParams();
  const prefs = usePreferences().data;
  const displayDay = (s: string, l: string) =>
    calendarLabel(s, prefs?.dateFormat) ?? fallback(s, l);
  const [text, search] = useState((params.get("q") || "").slice(0, 80)),
    q = useDebounce(text);
  const [status, setStatus] = useState<Filter>(
    z.enum(statuses).safeParse(params.get("status")).data || "all",
  );
  const [notice, send] = useState<Notice>(),
    [journal, show] = useState<Plant>(),
    [dialog, open] = useState<Dialog | undefined>(
      params.get("add") === "1" ? { kind: "add" } : undefined,
    );
  const [error, report] = useState(""),
    [busy, wait] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const initialHistory = useRef(params.get("history"));
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["plants", q, status],
    queryFn: ({ signal }) =>
      api(
        "/plants?q=" + encodeURIComponent(q) + "&status=" + status,
        list,
        "GET",
        undefined,
        undefined,
        signal,
      ),
    refetchInterval: 60000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    networkMode: "always",
  });
  useEffect(() => {
    const id = initialHistory.current;
    initialHistory.current = null;
    if (z.uuid().safeParse(id).success)
      api("/plants/" + id, detail)
        .then(show)
        .catch((e) => send({ message: t(reason(e)) }));
  }, [t]);
  useEffect(() => {
    const url = new URL(location.href);
    url.search = "";
    if (q) url.searchParams.set("q", q);
    if (status !== "all") url.searchParams.set("status", status);
    if (dialog?.kind === "add") url.searchParams.set("add", "1");
    if (journal) url.searchParams.set("history", journal.id);
    window.history.replaceState(null, "", url);
  }, [q, status, dialog, journal]);
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(
      () => void refetch(),
      Math.max(
        500,
        Date.parse(data.nextMidnight) - Date.parse(data.serverNow) + 50,
      ),
    );
    return () => clearTimeout(timer);
  }, [data, refetch]);
  function close() {
    if (
      !busy &&
      (!document.querySelector("[data-dirty=true]") ||
        confirm(t("common.discard")))
    )
      open(undefined);
  }
  async function remove(p: Plant) {
    if (busy) return;
    wait(true);
    report("");
    try {
      await api(
        "/plants/" + p.id,
        z.undefined(),
        "DELETE",
        undefined,
        p.version,
      );
      open(undefined);
      await refetch();
      send({ message: t("plants.deleted") });
    } catch (e) {
      report(t(reason(e)));
      void refetch();
    } finally {
      wait(false);
    }
  }
  const isFiltered = !!q || status !== "all";
  return (
    <div className="stack collection">
      <div className="row spread wrap">
        <div>
          <h1 className="serif">{t("garden.label")}</h1>
          <p className="dateline">
            {displayDay(data?.today || today, l)} ·{" "}
            {zone === "Europe/Moscow" ? t("common.moscow") : zone}
          </p>
        </div>
        <Button disabled={!mounted} onClick={() => open({ kind: "add" })}>
          <Plus />
          {t("plants.add")}
        </Button>
      </div>
      <div className="toolbar">
        <div className="filters">
          {statuses.map((k, i) => {
            const Icon = [Layers, TriangleAlert, Droplets, CalendarDays][i];
            return (
              <button
                key={k}
                className={"filter " + k}
                aria-pressed={status === k}
                onClick={() => setStatus(k)}
              >
                <Icon />
                {t("filter." + k)}
                <b>{data?.counts[k] ?? "–"}</b>
              </button>
            );
          })}
        </div>
        <div className="search">
          <Search />
          <input
            type="text"
            aria-label={t("plants.search")}
            placeholder={t("plants.search")}
            value={text}
            onChange={(e) => search(e.target.value)}
            maxLength={80}
          />
          {text && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => search("")}
              aria-label={t("common.clear")}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      {isError ? (
        <div role="alert">
          {t("errors.stale")}
          <Button onClick={() => refetch()}>{t("common.retry")}</Button>
        </div>
      ) : isPending ? (
        <div role="status" className="panel empty">
          {t("common.loading")}
        </div>
      ) : !data?.items.length ? (
        <div className="panel empty">
          <Botanical small />
          <h2>
            {t(
              q && status === "all"
                ? "plants.noResults"
                : isFiltered
                  ? "filter.empty"
                  : "plants.empty",
            )}
          </h2>
          <div className="row wrap justify-center">
            {isFiltered && (
              <Button
                variant="outline"
                onClick={() => {
                  search("");
                  setStatus("all");
                }}
              >
                <RotateCcw />
                {t("filter.reset")}
              </Button>
            )}
            {(!isFiltered || q) && (
              <Button disabled={!mounted} onClick={() => open({ kind: "add" })}>
                {t("plants.add")}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="cards">
          {data.items.map((p) => (
            <article className="panel stack" key={p.id}>
              <div className="row spread">
                <Avatar icon={p.icon} />
                <div className="row actions">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("water.history")}
                    title={t("water.history")}
                    onClick={() => show(p)}
                  >
                    <History />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("common.edit")}
                    title={t("common.edit")}
                    onClick={() => open({ kind: "edit", item: p })}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("common.delete")}
                    title={t("common.delete")}
                    onClick={() => {
                      report("");
                      open({ kind: "delete", item: p });
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              <div>
                <h2>
                  <a href={"/" + l + "/wiki/" + p.id}>{p.name}</a>
                </h2>
                <p className="sub">
                  {t("status.period", { days: p.intervalDays })}
                </p>
              </div>
              {p.description && <p className="excerpt">{p.description}</p>}
              <div className="cardFoot stack">
                <Status p={p} />
                <dl>
                  {[
                    [t("plants.last"), p.lastWateredOn],
                    [t("plants.next"), p.nextDueOn],
                  ].map(([label, d]) => (
                    <div key={label} className="row spread wrap">
                      <dt>{label}</dt>
                      <dd>{displayDay(d, l)}</dd>
                    </div>
                  ))}
                </dl>
                <Quick p={p} send={send} today={data.today} />
              </div>
            </article>
          ))}
        </div>
      )}
      {journal && (
        <Journal
          p={journal}
          today={data?.today || today}
          close={() => show(undefined)}
        />
      )}
      {notice && <Toast notice={notice} send={send} />}
      {dialog && (
        <Modal
          title={t(
            dialog.kind === "add"
              ? "plants.add"
              : dialog.kind === "edit"
                ? "plants.edit"
                : "common.delete",
          )}
          close={close}
        >
          {dialog.kind === "delete" ? (
            <div className="stack">
              <p className="copy">
                {t("plants.confirmDelete", { name: dialog.item.name })}
              </p>
              <p>{dialog.item.description}</p>
              {error && <p role="alert">{error}</p>}
              <div className="row end">
                <Button variant="ghost" onClick={close}>
                  {t("common.cancel")}
                </Button>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() => remove(dialog.item)}
                >
                  {t("common.delete")}
                </Button>
              </div>
            </div>
          ) : (
            <Editor
              zone={zone}
              initial={q}
              item={dialog.kind === "edit" ? dialog.item : undefined}
              today={data?.today || today}
              cancel={() => open(undefined)}
              finish={() => {
                if (dialog.kind === "add") {
                  setStatus("all");
                  search("");
                }
                open(undefined);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
