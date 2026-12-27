"use client";
import { Quick, Toast, Journal, type Notice } from "./journal";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus, X, Sprout, Pencil, Trash2 } from "lucide-react";
import { z } from "zod";
import { type Plant, list } from "@contracts";
import { Button } from "./ui/button";
import { Avatar, Modal, useDebounce } from "./picker";
import { Editor, formatDay } from "./editor";
import { api, reason } from "@/lib/client";
type Dialog = { kind: "add" } | { kind: "edit" | "delete"; item: Plant };
export function Collection({ today }: { today: string }) {
  const t = useTranslations(),
    l = useLocale();
  const [notice, send] = useState<Notice>(),
    [journal, show] = useState<Plant>();
  const [text, search] = useState(""),
    q = useDebounce(text);
  const [dialog, open] = useState<Dialog>(),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["plants", q],
    queryFn: ({ signal }) =>
      api(
        "/plants?q=" + encodeURIComponent(q),
        list,
        "GET",
        undefined,
        undefined,
        signal,
      ),
  });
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
    } catch (e) {
      report(t(reason(e)));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div className="row spread wrap">
        <h1>{t("garden.label")}</h1>
        <Button onClick={() => open({ kind: "add" })}>
          <Plus />
          {t("plants.add")}
        </Button>
      </div>
      <div className="search">
        <Search />
        <input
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
      {isError ? (
        <div role="alert">
          {t("errors.stale")}
          <Button onClick={() => refetch()}>{t("common.retry")}</Button>
        </div>
      ) : isPending ? (
        <p>{t("common.loading")}</p>
      ) : !data?.items.length ? (
        <div className="panel empty">
          <Sprout />
          <h2>{t(q ? "plants.noResults" : "plants.empty")}</h2>
          <Button onClick={() => open({ kind: "add" })}>
            {t("plants.add")}
          </Button>
        </div>
      ) : (
        <div className="cards">
          {data.items.map((p) => (
            <article className="panel stack" key={p.id}>
              <Avatar icon={p.icon} />
              <h2>{p.name}</h2>
              <p>{p.description}</p>
              <p>
                {t("plants.next")} · {formatDay(p.nextDueOn, l)}
              </p>
              <Quick p={p} send={send} today={data.today} />
              <Button variant="ghost" onClick={() => show(p)}>
                {t("water.history")}
              </Button>
              <div className="row">
                <Button onClick={() => open({ kind: "edit", item: p })}>
                  <Pencil />
                  {t("common.edit")}
                </Button>
                <Button
                  variant="ghost"
                  aria-label={t("common.delete")}
                  onClick={() => open({ kind: "delete", item: p })}
                >
                  <Trash2 />
                </Button>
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
              initial={q}
              item={dialog.kind === "edit" ? dialog.item : undefined}
              today={data?.today || today}
              cancel={() => open(undefined)}
              finish={() => {
                if (dialog.kind === "add") search("");
                open(undefined);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
