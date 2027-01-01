"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Health } from "@contracts";
import { api, ApiError, reason } from "@/lib/client";
import { Button } from "./ui/button";
export function Reset() {
  const t = useTranslations(),
    locale = useLocale(),
    token = useRef("");
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (location.hash) {
      token.current = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname);
    }
    if (!token.current) setError(t("recovery.invalid"));
    setReady(!!token.current);
  }, [t]);
  return (
    <form
      className="stack"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready || busy) return;
        const data = new FormData(e.currentTarget),
          password = data.get("password");
        if (password !== data.get("repeat"))
          return setError(t("recovery.mismatch"));
        setBusy(true);
        setError("");
        try {
          await api("/auth/reset", Health, "POST", {
            token: token.current,
            password,
          });
          location.replace("/" + locale + "/login");
        } catch (e) {
          setBusy(false);
          setError(
            e instanceof ApiError && [400, 403].includes(e.status)
              ? t("recovery.invalid")
              : t(reason(e)),
          );
        }
      }}
    >
      <h1>{t("recovery.title")}</h1>
      <p>{t("recovery.hint")}</p>
      {(["new", "repeat"] as const).map((id) => (
        <label key={id}>
          {t(id === "new" ? "recovery.title" : "recovery.repeat")}
          <input
            type="password"
            id={id + "-password"}
            name={id === "new" ? "password" : "repeat"}
            minLength={15}
            maxLength={128}
            required
            autoComplete="new-password"
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <Button disabled={!ready || busy} type="submit">
        {t("recovery.save")}
      </Button>
    </form>
  );
}
