import { check } from "@/lib/server";
import { translator, type Route } from "@/lib/locale";
import { Header } from "@/components/shell";
import { Botanical } from "@/components/botanical";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Droplets,
  BookOpen,
  CalendarDays,
  History,
} from "lucide-react";
export async function generateMetadata({ params }: Route) {
  const { locale } = await params,
    t = translator(locale),
    base = process.env.APP_ORIGIN;
  return {
    title: t("landing.metaTitle"),
    description: t("landing.metaDescription"),
    alternates: {
      canonical: base + "/" + locale,
      languages: {
        en: base + "/en",
        ru: base + "/ru",
        "x-default": base + "/",
      },
    },
  };
}
export default async function Home({ params }: Route) {
  const { locale } = await params,
    t = translator(locale),
    [one, two] = t("landing.title").split("\n");
  await check(locale, undefined, true);
  return (
    <div className="public">
      <Header />
      <main>
        <section className="hero">
          <div>
            <h1>
              {one}
              <br />
              <span>{two}</span>
            </h1>
            <p>{t("landing.intro")}</p>
            <Button asChild>
              <a href={"/" + locale + "/login"}>
                {t("landing.owner")}
                <ArrowRight />
              </a>
            </Button>
          </div>
          <div className="art">
            <Botanical />
            <div className="preview" aria-label={t("landing.example")}>
              <span className="pill-icon">
                <Droplets />
              </span>
              <div>
                <strong>{t("garden.preview")}</strong>
                <p>{t("status.today")}</p>
              </div>
            </div>
          </div>
        </section>
        <section className="features" aria-label={t("garden.about")}>
          {(
            [
              [CalendarDays, "timing", "status"],
              [History, "diary", "history"],
              [BookOpen, "guide", "wiki"],
            ] as const
          ).map(([Icon, label, k]) => (
            <div className="feature" key={k}>
              <span className="pill-icon">
                <Icon />
              </span>
              <div>
                <h2>{t(`garden.${label}`)}</h2>
                <p>{t(`landing.${k}`)}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
