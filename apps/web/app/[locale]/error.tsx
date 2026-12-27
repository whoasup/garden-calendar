"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
export default function ErrorView({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <main className="panel empty">
      <h1>{t("errors.UNAVAILABLE")}</h1>
      <Button onClick={() => reset()}>{t("common.retry")}</Button>
    </main>
  );
}
