import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/shell";
import { Avatar } from "@/components/picker";
import { Editor } from "@/components/editor";
import { Status } from "@/components/status";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pencil, History, NotebookPen } from "lucide-react";
import { check, read } from "@/lib/server";
import { detail, directory, preferences, calendarLabel } from "@contracts";
import { translator } from "@/lib/locale";
export type EntryRoute = { params: Promise<{ locale: string; id: string }> };
export async function Entry({
  params,
  editing = false,
}: EntryRoute & { editing?: boolean }) {
  const { locale: l, id } = await params,
    t = translator(l),
    target = "/wiki/" + id + (editing ? "/edit" : "");
  const session = await check(l, target);
  if (!z.uuid().safeParse(id).success) notFound();
  const p = await read("/plants/" + id, detail);
  if (!p) redirect("/" + l + "/login?returnTo=" + encodeURIComponent(target));
  const species = p.speciesKey
    ? (await read("/species", directory))?.items.find(
        (s) => s.key === p.speciesKey,
      )
    : undefined;
  const prefs = await read("/preferences", preferences);
  const day = (s: string) =>
    calendarLabel(s, prefs?.dateFormat) ??
    new Intl.DateTimeFormat(l === "ru" ? "ru-RU" : "en-US", {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(new Date(s));
  return (
    <>
      <Header privatePage />
      <main className="stack wiki entry">
        <a
          className="row textlink"
          href={"/" + l + "/wiki" + (editing ? "/" + id : "")}
        >
          <ArrowLeft />
          {t(editing ? "common.back" : "wiki.back")}
        </a>
        <article className="panel stack">
          <div className="row">
            <Avatar icon={p.icon} />
            <div className="min-w-0">
              <h1 className="serif">{editing ? t("wiki.edit") : p.name}</h1>
              {species && (
                <p>
                  {species.names[l === "en" ? "en" : "ru"]} ·{" "}
                  <em>{species.latinName}</em>
                </p>
              )}
            </div>
          </div>
          {editing ? (
            <Editor
              zone={session.timeZone}
              wiki
              item={p}
              today={session.today}
            />
          ) : (
            <>
              <Status p={p} />
              {p.description && <p className="copy">{p.description}</p>}
              <dl className="details">
                {[
                  [
                    t("plants.interval"),
                    t("status.period", { days: p.intervalDays }),
                  ],
                  [t("plants.last"), day(p.lastWateredOn)],
                  [t("plants.next"), day(p.nextDueOn)],
                ].map(([k, v]) => (
                  <div className="row spread wrap" key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <h2 className="row">
                <NotebookPen />
                {t("wiki.notes")}
              </h2>
              <p className="copy">{p.careNotes || t("wiki.noNotes")}</p>
              <div className="row wrap">
                <Button asChild>
                  <a href={"/" + l + target + "/edit"}>
                    <Pencil />
                    {t("wiki.edit")}
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href={"/" + l + "/dashboard?history=" + p.id}>
                    <History />
                    {t("water.history")}
                  </a>
                </Button>
              </div>
            </>
          )}
        </article>
      </main>
    </>
  );
}
