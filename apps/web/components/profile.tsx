"use client";
import { PersonalExport } from "./personal-export";
import { PreferencesPanel, usePreferences } from "./preferences";
import { calendarLabel } from "@contracts";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Eye, EyeOff, Search, UserRound } from "lucide-react";
import { profile, previewProfile, visibleProfile, username } from "@contracts";
import type { z } from "zod";
import { api, ApiError, reason } from "@/lib/client";
import { Button } from "./ui/button";

type CardData = z.infer<typeof visibleProfile>;
function Card({ data }: { data: CardData }) {
  const prefs = usePreferences().data;
  const t = useTranslations(),
    locale = useLocale();
  return (
    <div className="stack profile-card">
      <div className="row">
        <span className="profile-avatar">
          {(data.displayName || data.login).slice(0, 1).toUpperCase()}
        </span>
        <div>
          {data.displayName && <strong>{data.displayName}</strong>}
          <p>@{data.login}</p>
        </div>
      </div>
      {data.bio && <p>{data.bio}</p>}
      {data.joined && (
        <small>
          {t("profile.joined", {
            date:
              calendarLabel(data.joined, prefs?.dateFormat) ??
              new Intl.DateTimeFormat(locale, {
                dateStyle: "long",
                timeZone: "UTC",
              }).format(new Date(data.joined)),
          })}
        </small>
      )}
    </div>
  );
}
function Lookup() {
  const t = useTranslations(),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState<CardData>(),
    [error, setError] = useState("");
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setError("");
        setResult(undefined);
        const login = String(new FormData(e.currentTarget).get("login")).trim();
        if (!username.safeParse(login).success)
          return setError(t("profile.invalid"));
        setBusy(true);
        try {
          setResult(
            await api("/profile/search", visibleProfile, "POST", { login }),
          );
        } catch (err) {
          setError(
            err instanceof ApiError && err.status === 404
              ? t("profile.missing")
              : t(reason(err)),
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="row">
        <Search />
        <h2>{t("profile.search")}</h2>
      </div>
      <label>
        {t("profile.exact")}
        <input
          id="lookup"
          name="login"
          autoCapitalize="none"
          autoComplete="off"
          maxLength={64}
          required
          readOnly={busy}
          onChange={() => {
            setError("");
            setResult(undefined);
          }}
        />
      </label>
      <Button type="submit" variant="outline" disabled={busy}>
        {t("profile.find")}
      </Button>
      <div id="result" aria-live="polite">
        {error}
        {result && <Card data={result} />}
      </div>
    </form>
  );
}
export function Profile({ initial }: { initial: z.infer<typeof profile> }) {
  const locale = useLocale();
  const t = useTranslations(),
    [saved, setSaved] = useState(initial.settings),
    [s, set] = useState(initial.settings),
    [busy, setBusy] = useState(false),
    [notice, notify] = useState("");
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  return (
    <main className="security-page stack">
      <div>
        <p className="dateline">@{initial.login}</p>
        <h1 className="serif">{t("profile.title")}</h1>
        {initial.admin && (
          <a className="textlink" href={"/" + locale + "/admin"}>
            {t("nav.admin")}
          </a>
        )}
      </div>
      <div className="security-panels">
        <form
          className="panel stack"
          data-dirty={dirty}
          onChange={() => notify("")}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!dirty || busy) return;
            setBusy(true);
            try {
              const next = await api("/profile", profile, "PATCH", s);
              setSaved(next.settings);
              set(next.settings);
              notify(t("profile.saved"));
            } catch (err) {
              notify(t(reason(err)));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="row">
            <UserRound />
            <h2>{t("profile.about")}</h2>
          </div>
          <label>
            {t("profile.name")}
            <input
              disabled={busy}
              maxLength={64}
              value={s.displayName}
              onChange={(e) => set({ ...s, displayName: e.target.value })}
            />
          </label>
          <label>
            {t("profile.bio")}
            <textarea
              disabled={busy}
              maxLength={320}
              rows={3}
              value={s.bio}
              onChange={(e) => set({ ...s, bio: e.target.value })}
            />
          </label>
          {(["discoverable", "showName", "showBio", "showJoined"] as const).map(
            (key) => (
              <label key={key} className="remember-choice">
                <input
                  type="checkbox"
                  disabled={busy || (!s.discoverable && key !== "discoverable")}
                  checked={s[key]}
                  onChange={(e) => set({ ...s, [key]: e.target.checked })}
                />
                {t("profile." + key)}
              </label>
            ),
          )}
          <Button type="submit" disabled={!dirty || busy}>
            {t("profile.save")}
          </Button>
          <small role="status">
            {notice || (dirty ? t("profile.dirty") : "")}
          </small>
        </form>
        <div className="stack">
          <section className="panel stack">
            <div className="row">
              {s.discoverable ? <Eye /> : <EyeOff />}
              <h2>
                {t(s.discoverable ? "profile.preview" : "profile.hidden")}
              </h2>
            </div>
            {s.discoverable ? (
              <Card data={previewProfile({ ...initial, settings: s })} />
            ) : (
              <p>{t("profile.hint")}</p>
            )}
          </section>
          <Lookup key={JSON.stringify(saved)} />
        </div>
      </div>
      <PreferencesPanel />
      <PersonalExport login={initial.login} />
    </main>
  );
}
