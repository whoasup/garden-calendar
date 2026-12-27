import { z } from "zod";
import { list, query } from "@contracts";
import { Header } from "@/components/shell";
import { Avatar } from "@/components/picker";
import { Status } from "@/components/status";
import { Button } from "@/components/ui/button";
import { ChevronRight, Search, Plus } from "lucide-react";
import { check, privateMeta, read } from "@/lib/server";
import { translator, type Route } from "@/lib/locale";
import { redirect } from "next/navigation";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.wiki");
}
export default async function Wiki({
  params,
  searchParams,
}: Route & { searchParams: Promise<{ q?: string }> }) {
  const { locale: l } = await params,
    t = translator(l);
  await check(l, "/wiki");
  const q = z.optional(query).safeParse((await searchParams).q).data || "";
  const data = await read(
    "/plants?status=all&q=" + encodeURIComponent(q),
    list,
  );
  if (!data) redirect("/" + l + "/login?returnTo=%2Fwiki");
  const items = data.items.sort(
    (a, b) => a.name.localeCompare(b.name, l) || a.id.localeCompare(b.id),
  );
  return (
    <>
      <Header privatePage />
      <main className="stack wiki">
        <h1 className="serif">{t("wiki.title")}</h1>
        <form className="row" action={"/" + l + "/wiki"} method="get">
          <div className="search">
            <Search />
            <input
              aria-label={t("wiki.search")}
              name="q"
              placeholder={t("wiki.search")}
              maxLength={80}
              defaultValue={q}
            />
          </div>
          <Button aria-label={t("wiki.search")} size="icon">
            <Search />
          </Button>
        </form>
        {q && (
          <a className="textlink" href={"/" + l + "/wiki"}>
            {t("common.clear")}
          </a>
        )}
        {!items.length ? (
          <div className="panel empty">
            <h2>{t(q ? "plants.noResults" : "wiki.empty")}</h2>
            <Button asChild>
              <a href={"/" + l + "/dashboard?add=1"}>
                <Plus />
                {t("plants.add")}
              </a>
            </Button>
          </div>
        ) : (
          <div className="panel library">
            {items.map((p) => (
              <a
                className="row record"
                key={p.id}
                href={"/" + l + "/wiki/" + p.id}
              >
                <Avatar icon={p.icon} />
                <div className="grow min-w-0">
                  <strong>{p.name}</strong>
                  <p className="excerpt">
                    {p.description ||
                      t("status.period", { days: p.intervalDays })}
                  </p>
                </div>
                <Status p={p} />
                <ChevronRight />
              </a>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
