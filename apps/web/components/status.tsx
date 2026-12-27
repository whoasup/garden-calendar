"use client";
import { useTranslations } from "next-intl";
import { TriangleAlert, Droplets, CalendarDays } from "lucide-react";
import type { Plant } from "@contracts";
export function Status({ p }: { p: Plant }) {
  const t = useTranslations(),
    Icon =
      p.deltaDays < 0 ? TriangleAlert : p.deltaDays ? CalendarDays : Droplets;
  return (
    <span className={"badge " + p.status}>
      <Icon />
      {p.deltaDays === 1
        ? t("status.tomorrow")
        : t("status." + p.status, { days: Math.abs(p.deltaDays) })}
    </span>
  );
}
