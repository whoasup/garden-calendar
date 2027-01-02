"use client";
import { useState, useEffect } from "react";
import { useForm } from "@tanstack/react-form";
import { useTranslations, useLocale } from "next-intl";
import { Eye, EyeOff, LogOut, ArrowRight } from "lucide-react";
import { session, credentials } from "@contracts";
import { api, ApiError, signOut, reason } from "@/lib/client";
import { Button } from "./ui/button";
export function Login({ target }: { target: string }) {
  const [hydrated, ready] = useState(false);
  useEffect(() => ready(true), []);
  const t = useTranslations(),
    l = useLocale(),
    [reveal, show] = useState(false),
    [error, setError] = useState("");
  const [remember, setRemember] = useState(false),
    [challenge, setChallenge] = useState(false),
    [code, setCode] = useState("");
  const form = useForm({
    defaultValues: { login: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        if (!credentials.safeParse(value).success)
          throw new ApiError("UNAUTHORIZED", 401);
        await api("/auth/login", session, "POST", {
          ...value,
          remember,
          code: code || undefined,
        });
        location.replace("/" + l + target);
      } catch (e) {
        setCode("");
        if (e instanceof ApiError && e.code === "FACTOR_REQUIRED") {
          setChallenge(true);
          return;
        }
        if (!challenge) form.setFieldValue("password", "");
        setError(
          e instanceof ApiError && e.status === 401
            ? t(challenge ? "security.bad" : "auth.invalid")
            : e instanceof ApiError && e.status === 429
              ? t("auth.limited", { seconds: e.seconds })
              : t(reason(e)),
        );
      }
    },
  });
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {(["login", "password"] as const).map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <div>
              <label htmlFor={name}>{t("auth." + name)}</label>
              <div className="relative">
                <input
                  disabled={!hydrated}
                  id={name}
                  autoComplete={
                    name === "login" ? "username" : "current-password"
                  }
                  type={name === "login" || reveal ? "text" : "password"}
                  required
                  maxLength={name === "login" ? 64 : 128}
                  value={field.state.value}
                  onChange={(e) => {
                    if (challenge) {
                      setChallenge(false);
                      setCode("");
                    }
                    field.handleChange(e.target.value);
                  }}
                />
                {name === "password" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="eye"
                    type="button"
                    aria-label={t(reveal ? "auth.hide" : "auth.show")}
                    onClick={() => show(!reveal)}
                  >
                    {reveal ? <EyeOff /> : <Eye />}
                  </Button>
                )}
              </div>
            </div>
          )}
        </form.Field>
      ))}
      {challenge && (
        <label>
          {t("security.challenge")}
          <input
            id="factor-code"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={40}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
      )}
      <label className="remember-choice">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        {t("security.remember")}
      </label>
      {error && <p role="alert">{error}</p>}
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(pending) => (
          <Button disabled={pending || !hydrated}>
            {pending ? t("common.loading") : t("auth.submit")}
            <ArrowRight />
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
export function Logout() {
  const t = useTranslations(),
    [failed, fail] = useState(false),
    [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    const ch =
      "BroadcastChannel" in window
        ? new BroadcastChannel("garden-session")
        : null;
    if (ch)
      ch.onmessage = () =>
        document.body.style.visibility !== "hidden" &&
        location.replace("/" + document.documentElement.lang + "/login");
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    const hide = () => {
      document.body.style.visibility = "hidden";
    };
    window.addEventListener("pageshow", restore);
    window.addEventListener("pagehide", hide);
    return () => {
      ch?.close();
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("pagehide", hide);
    };
  }, []);
  async function exit() {
    try {
      setReady(false);
      await signOut();
    } catch {
      fail(true);
    }
  }
  return failed ? (
    <div className="locked" role="alert">
      <p>{t("auth.unconfirmed")}</p>
      <Button onClick={exit}>{t("common.retry")}</Button>
    </div>
  ) : (
    <Button
      variant="ghost"
      size="icon"
      disabled={!ready}
      aria-label={t("nav.logout")}
      onClick={exit}
    >
      <LogOut />
    </Button>
  );
}
