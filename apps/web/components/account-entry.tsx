"use client";
import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  admission,
  registration,
  accountResult,
  signup,
  setup,
} from "@contracts";
import { api, ApiError } from "@/lib/client";
import { Button } from "./ui/button";
import { Login } from "./login";
import type { z } from "zod";

export function Entry({ target }: { target: string }) {
  const t = useTranslations(),
    locale = useLocale();
  const [mode, setMode] = useState<z.infer<typeof admission>["mode"]>();
  const [editing, edit] = useState(false),
    [busy, wait] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api("/admission", admission, "GET", undefined, undefined, controller.signal)
      .then((result) => setMode(result.mode))
      .catch(() => {
        if (!controller.signal.aborted) notify("errors.UNAVAILABLE");
      });
    return () => controller.abort();
  }, []);
  const first = mode === "setup";
  const title = first
    ? "entry.setup"
    : editing
      ? "entry.signup"
      : "auth.heading";
  return (
    <>
      <h1 className="serif">{t(title)}</h1>
      {message && <p role="status">{t(message)}</p>}
      {!editing && !first ? (
        <>
          <Login target={target} />
          {mode && mode !== "admin" && (
            <Button
              variant="outline"
              onClick={() => {
                edit(true);
                notify("");
              }}
            >
              {t("entry.signup")}
            </Button>
          )}
        </>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const parsed = (first ? setup : signup).safeParse(
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            if (!parsed.success) {
              notify("entry.invalid");
              return;
            }
            wait(true);
            notify("");
            try {
              const result = await api(
                first ? "/setup" : "/register",
                accountResult,
                "POST",
                parsed.data,
              );
              if (first && "mode" in parsed.data)
                setMode(registration.parse(parsed.data.mode));
              notify("entry." + result.status);
              edit(false);
            } catch (err) {
              notify(
                err instanceof ApiError && err.code === "ACCOUNT_LIMIT"
                  ? "entry.full"
                  : err instanceof ApiError && err.status === 429
                    ? "errors.RATE_LIMITED"
                    : "entry.invalid",
              );
            } finally {
              wait(false);
            }
          }}
        >
          {(first || mode === "invite") && (
            <label>
              {t(first ? "entry.setupToken" : "entry.inviteToken")}
              <input
                name="token"
                type="password"
                required
                autoComplete="off"
                maxLength={64}
              />
            </label>
          )}
          {first && (
            <>
              <label>
                {t("entry.name")}
                <input name="name" required maxLength={80} />
              </label>
              <label>
                {t("entry.locale")}
                <select name="locale" defaultValue={locale}>
                  <option value="en">{t("nav.english")}</option>
                  <option value="ru">{t("nav.russian")}</option>
                </select>
              </label>
              <label>
                {t("entry.zone")}
                <select name="timeZone" defaultValue="Europe/Moscow">
                  {["UTC", ...Intl.supportedValuesOf("timeZone")].map(
                    (zone) => (
                      <option key={zone}>{zone}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                {t("entry.policy")}
                <select name="mode">
                  {registration.options.map((m) => (
                    <option key={m} value={m}>
                      {t("entry." + m)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <p>{t("entry.hint")}</p>
          <label>
            {t("auth.login")}
            <input
              name="login"
              required
              minLength={3}
              maxLength={64}
              autoComplete="username"
            />
          </label>
          <label>
            {t("auth.password")}
            <input
              name="password"
              type="password"
              required
              minLength={15}
              maxLength={128}
              autoComplete="new-password"
            />
          </label>
          <Button disabled={busy} type="submit">
            {t(title)}
          </Button>
          {!first && (
            <Button
              disabled={busy}
              type="button"
              variant="ghost"
              onClick={() => {
                edit(false);
                notify("");
              }}
            >
              {t("entry.back")}
            </Button>
          )}
        </form>
      )}
    </>
  );
}
