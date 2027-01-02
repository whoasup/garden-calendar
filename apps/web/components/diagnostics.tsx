"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Database,
  HardDrive,
  MemoryStick,
  Users,
  Mail,
} from "lucide-react";
import { diagnostics, mailCheck } from "@contracts";
import { api, ApiError } from "@/lib/client";
import { personalTime, usePreferences } from "./preferences";
import { Button } from "./ui/button";

export function Diagnostics() {
  const t = useTranslations("monitor"),
    l = useLocale(),
    prefs = usePreferences().data;
  const { data, isError, refetch, isFetching } = useQuery({
    queryKey: ["diagnostics"],
    queryFn: ({ signal }) =>
      api(
        "/admin/diagnostics",
        diagnostics,
        "GET",
        undefined,
        undefined,
        signal,
      ),
    refetchInterval: 30000,
  });
  const [checking, wait] = useState(false),
    [result, set] = useState("");
  const size = (n: number) =>
    new Intl.NumberFormat(l, {
      style: "unit",
      unit: n >= 1e9 ? "gigabyte" : "megabyte",
      maximumFractionDigits: 1,
    }).format(n / (n >= 1e9 ? 1e9 : 1e6));
  const duration = (n: number, unit: string) =>
    new Intl.NumberFormat(l, {
      style: "unit",
      unit,
      maximumFractionDigits: 1,
    }).format(n);
  async function verify() {
    wait(true);
    set("");
    try {
      const response = await api("/admin/smtp/verify", mailCheck, "POST", {});
      set(response.status);
    } catch (e) {
      set(e instanceof ApiError && e.status === 403 ? "stale" : "failed");
    } finally {
      wait(false);
      void refetch();
    }
  }
  return (
    <section className="panel stack" data-testid="diagnostics">
      <div className="row spread">
        <div className="row">
          <Activity />
          <h2>{t("title")}</h2>
        </div>
        <Button
          disabled={isFetching}
          variant="outline"
          onClick={() => refetch()}
        >
          {t("refresh")}
        </Button>
      </div>
      {isError ? (
        <p role="alert">{t("unavailable")}</p>
      ) : (
        data && (
          <>
            <div className="metrics">
              <div>
                <Database />
                <strong>PostgreSQL</strong>
                <span>
                  {size(data.databaseBytes)} ·{" "}
                  {duration(data.queryMs, "millisecond")}
                </span>
              </div>
              <div>
                <MemoryStick />
                <strong>{t("memory")}</strong>
                <span>{size(data.rssBytes)}</span>
              </div>
              <div>
                <HardDrive />
                <strong>{t("disk")}</strong>
                {data.storage ? (
                  <>
                    <span>
                      {size(data.storage.available)} /{" "}
                      {size(data.storage.total)}
                    </span>
                    {data.storage.available / data.storage.total < 0.1 && (
                      <b role="alert">{t("low")}</b>
                    )}
                  </>
                ) : (
                  t("unknown")
                )}
              </div>
              <div>
                <Users />
                <strong>{t("active")}</strong>
                <span>
                  {data.active} / {data.active + data.blocked + data.pending}
                </span>
              </div>
            </div>
            <small>
              v{data.version} · {t("uptime")}{" "}
              {duration(data.uptimeSeconds / 60, "minute")} · {t("updated")}{" "}
              {personalTime(new Date(data.checkedAt), l, prefs ?? {})}
            </small>
            <div className="row spread">
              <div className="row">
                <Mail />
                <strong>{t(data.smtp)}</strong>
              </div>
              {data.smtp === "configured" && (
                <Button variant="outline" disabled={checking} onClick={verify}>
                  {t(checking ? "checking" : "check")}
                </Button>
              )}
            </div>
            <small>{t(data.smtp === "configured" ? "hint" : "config")}</small>
            {result && data.smtp === "configured" && (
              <p role="status">{t(result)}</p>
            )}
          </>
        )
      )}
    </section>
  );
}
