"use client";
import { useEffect, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  KeyRound,
  Monitor,
  ShieldCheck,
  Smartphone,
  Download,
  RefreshCw,
} from "lucide-react";
import { personalTime, usePreferences } from "./preferences";
import { QRCodeSVG } from "qrcode.react";
import { z } from "zod";
import {
  deviceList,
  backupCodes,
  enrollment,
  Health,
  factorRequest,
} from "@contracts";
import { api, ApiError, leave } from "@/lib/client";
import { Button } from "./ui/button";

type Action = z.infer<typeof factorRequest>["action"];
export function Security({ login }: { login: string }) {
  const t = useTranslations("security"),
    l = useLocale();
  const [data, setData] = useState<z.infer<typeof deviceList>>(),
    [action, choose] = useState<Action>(),
    [pending, setPending] = useState<z.infer<typeof enrollment>>(),
    [codes, setCodes] = useState<string[]>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [all, ask] = useState(false);
  const refresh = useCallback(async () => {
    try {
      setData(await api("/auth/devices", deviceList));
      fail("");
    } catch {
      fail("error");
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  function reset() {
    choose(undefined);
    setPending(undefined);
    fail("");
    notify("");
  }
  async function revoke(id?: string) {
    wait(true);
    try {
      await api(
        "/auth/devices" + (id ? "/" + id : ""),
        z.undefined(),
        "DELETE",
      );
      if (!id) {
        leave();
        return;
      }
      await refresh();
      notify("closed");
    } catch {
      fail("error");
    } finally {
      wait(false);
    }
  }
  function download() {
    if (!codes) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([codes.join("\n") + "\n"], { type: "text/plain" }),
    );
    link.download = "garden-recovery.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const prefs = usePreferences().data;
  const fmt = { format: (date: Date) => personalTime(date, l, prefs ?? {}) };
  return (
    <main className="security-page stack">
      <div>
        <p className="dateline">@{login}</p>
        <h1 className="serif">{t("heading")}</h1>
      </div>
      {error && <p role="alert">{t(error)}</p>}
      {notice && <p role="status">{t(notice)}</p>}
      {!data ? (
        <Button variant="outline" onClick={refresh}>
          {t("refresh")}
        </Button>
      ) : (
        <div className="security-panels">
          <section className="panel stack">
            <div className="row spread">
              <ShieldCheck />
              <strong className="security-badge">
                {t(data.enabled ? "on" : "off")}
              </strong>
            </div>
            <h2>{t("title")}</h2>
            {codes ? (
              <div className="stack" role="status">
                <strong>{t("save")}</strong>
                <p>{t("warning")}</p>
                <div className="backup-grid">
                  {codes.map((code, i) => (
                    <code key={i}>{code}</code>
                  ))}
                </div>
                <Button variant="outline" onClick={download}>
                  <Download />
                  {t("download")}
                </Button>
                <Button onClick={() => setCodes(undefined)}>
                  {t("saved")}
                </Button>
              </div>
            ) : action ? (
              <form
                key={action}
                className="stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  const form = e.currentTarget;
                  const body = {
                    action,
                    ...Object.fromEntries(new FormData(form)),
                  };
                  wait(true);
                  fail("");
                  form.reset();
                  try {
                    if (action === "start") {
                      const result = await api(
                        "/auth/factor",
                        enrollment,
                        "POST",
                        body,
                      );
                      setPending(result);
                      choose("confirm");
                      return;
                    }
                    if (action === "disable") {
                      await api("/auth/factor", Health, "POST", body);
                      reset();
                      notify("disabled");
                    } else {
                      const result = await api(
                        "/auth/factor",
                        backupCodes,
                        "POST",
                        body,
                      );
                      reset();
                      setCodes(result.codes);
                    }
                    await refresh();
                  } catch (e) {
                    fail(
                      e instanceof ApiError && e.status === 403
                        ? "bad"
                        : "error",
                    );
                  } finally {
                    wait(false);
                  }
                }}
              >
                {pending && (
                  <>
                    <p>{t("qr")}</p>
                    <QRCodeSVG
                      className="otp-image"
                      value={pending.uri}
                      size={192}
                      marginSize={4}
                    />
                    <code id="totp-secret">{pending.secret}</code>
                  </>
                )}
                <p>{t(action === "rotate" ? "replace" : "expired")}</p>
                <label>
                  {t("password")}
                  <input
                    type="password"
                    name="password"
                    id="security-password"
                    required
                    autoComplete="current-password"
                    maxLength={128}
                  />
                </label>
                {action !== "start" && (
                  <label>
                    {t(action === "confirm" ? "otp" : "challenge")}
                    <input
                      name="code"
                      id="security-code"
                      autoComplete="one-time-code"
                      required
                      maxLength={40}
                    />
                    {action !== "confirm" && <small>{t("new")}</small>}
                  </label>
                )}
                <Button disabled={busy}>
                  {t(action === "start" ? "continue" : action)}
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  disabled={busy}
                  onClick={reset}
                >
                  {t("cancel")}
                </Button>
              </form>
            ) : (
              <>
                <p>{t(data.available ? "intro" : "unavailable")}</p>
                {data.enabled && (
                  <strong>
                    {t("remaining")} · {data.remaining}
                  </strong>
                )}
                {data.available &&
                  (data.enabled ? (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => choose("rotate")}
                      >
                        <KeyRound />
                        {t("rotate")}
                      </Button>
                      <Button variant="ghost" onClick={() => choose("disable")}>
                        {t("disable")}
                      </Button>
                    </>
                  ) : (
                    <Button onClick={() => choose("start")}>
                      <KeyRound />
                      {t("start")}
                    </Button>
                  ))}
              </>
            )}
          </section>
          <section className="panel stack">
            <div className="row spread">
              <h2>{t("sessions")}</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("refresh")}
                onClick={refresh}
              >
                <RefreshCw />
              </Button>
            </div>
            {data.devices.map((d) => (
              <div className="session-row" key={d.id}>
                <div className="row">
                  {/iOS|Android/.test(d.agent) ? <Smartphone /> : <Monitor />}
                  <strong>{d.agent || t("agent")}</strong>
                </div>
                <small>
                  {t("since")} · {fmt.format(new Date(d.createdAt))}
                </small>
                <small>
                  {t("seen")} · {fmt.format(new Date(d.lastSeen))}
                </small>
                {d.current ? (
                  <strong className="security-badge">{t("here")}</strong>
                ) : (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => revoke(d.id)}
                  >
                    {t("end")}
                  </Button>
                )}
              </div>
            ))}
            {all ? (
              <>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() => revoke()}
                >
                  {t("sure")}
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => ask(false)}
                >
                  {t("cancel")}
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => ask(true)}>
                {t("all")}
              </Button>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
