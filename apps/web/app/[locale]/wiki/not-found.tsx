"use client";
import { useLocale, useTranslations } from "next-intl";
export default function Missing() {
  const t = useTranslations(),
    l = useLocale();
  return (
    <main className="stack wiki">
      <h1>{t("wiki.missing")}</h1>
      <a className="textlink" href={"/" + l + "/wiki"}>
        {t("wiki.back")}
      </a>
    </main>
  );
}
