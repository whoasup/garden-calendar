"use client";
import { Diagnostics } from "./diagnostics";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Users, Ticket, Settings, History, ShieldCheck } from "lucide-react";
import { adminOverview, Health, invitation, registration } from "@contracts";
import { api, ApiError, leave } from "@/lib/client";
import { Button } from "./ui/button";
import { usePreferences, personalTime } from "./preferences";

export function Admin({ login }: { login: string }) {
  const t = useTranslations(),
    l = useLocale(),
    p = usePreferences().data;
  const { data, refetch, isError } = useQuery({
    queryKey: ["admin"],
    queryFn: () => api("/admin/accounts", adminOverview),
  });
  const [editing, setEditing] = useState(false);
  const [q, search] = useState(""),
    [filter, select] = useState("all"),
    [mode, choose] = useState(""),
    [busy, wait] = useState(false),
    [status, report] = useState(""),
    [token, reveal] = useState("");
  const fmt = (value: string) => personalTime(new Date(value), l, p ?? {});
  const label = (action: string) =>
    action.startsWith("policy.")
      ? t("entry.policy") + " · " + t("entry." + action.slice(7))
      : t("admin." + action);
  async function perform(
    path: string,
    body: Record<string, string | number | null>,
    action: string,
    target: string,
  ) {
    if (
      busy ||
      (!["invite", "create"].includes(action) &&
        !confirm(t("admin.confirm", { action: label(action), login: target })))
    )
      return false;
    wait(true);
    report("");
    reveal("");
    try {
      if (action === "invite")
        reveal((await api("/admin/invites", invitation, "POST", {})).token);
      else await api("/admin/" + path, Health, "POST", body);
      if (
        target === login &&
        ["terminate", "revoke", "block"].includes(action)
      ) {
        leave();
        return true;
      }
      choose("");
      await refetch();
      report(t("admin.saved"));
      return true;
    } catch (err) {
      report(
        t(
          err instanceof ApiError && err.code === "ACCOUNT_LIMIT"
            ? "admin.capacity"
            : err instanceof ApiError && err.status === 403
              ? "admin.fresh"
              : err instanceof ApiError && err.status === 409
                ? "admin.conflict"
                : "admin.error",
        ),
      );
      return false;
    } finally {
      wait(false);
    }
  }
  const rows = data?.accounts.filter(
    (a) =>
      a.login.includes(q.trim().toLowerCase()) &&
      (filter === "all" || filter === a.state),
  );
  return (
    <main className="security-page stack">
      <div className="row spread">
        <div>
          <p className="dateline">@{login}</p>
          <h1 className="serif">{t("nav.admin")}</h1>
        </div>
        <Button disabled={busy} variant="outline" onClick={() => refetch()}>
          {t("admin.retry")}
        </Button>
      </div>
      {(status || isError) && (
        <p className="admin-status" role="status">
          {isError ? t("admin.error") : status}
        </p>
      )}
      {data && !isError && <Diagnostics />}
      {data && (
        <div className="security-panels">
          <div className="stack">
            <section className="panel stack">
              <div className="row">
                <Users />
                <h2>
                  {t("admin.users")} · {data.accounts.length}
                </h2>
              </div>
              <label>
                {t("admin.search")}
                <input
                  type="search"
                  id="admin-search"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="admin-actions">
                {["all", "pending", "blocked"].map((k) => (
                  <Button
                    key={k}
                    variant={filter === k ? "default" : "outline"}
                    aria-pressed={filter === k}
                    onClick={() => select(k)}
                  >
                    {label(k)} ·{" "}
                    {k === "all"
                      ? data.accounts.length
                      : data.accounts.filter((a) => a.state === k).length}
                  </Button>
                ))}
              </div>
              {!rows?.length && <p>{label("empty")}</p>}
              {rows?.map((a) => (
                <div key={a.login} className="session-row account-row">
                  <div className="row spread">
                    <strong>@{a.login}</strong>
                    <small className="security-badge">{label(a.state)}</small>
                  </div>
                  <small>{label(a.admin ? "role" : "member")}</small>
                  <div className="admin-actions">
                    {(a.state === "pending"
                      ? ["approve", "reject"]
                      : a.state === "blocked"
                        ? ["unblock"]
                        : a.login === login
                          ? []
                          : [a.admin ? "revoke" : "grant", "terminate", "block"]
                    ).map((action) => (
                      <Button
                        key={action}
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          perform(
                            "accounts",
                            { login: a.login, action },
                            action,
                            a.login,
                          )
                        }
                      >
                        {label(action)}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
            <section className="panel stack">
              <div className="row">
                <History />
                <h2>{label("log")}</h2>
              </div>
              {!data.audit.length && <p>{label("empty")}</p>}
              {data.audit.map((e, i) => (
                <div className="session-row" key={i}>
                  <strong>{label(e.action)}</strong>
                  <small>
                    {e.actor ?? label("unknown")} ·{" "}
                    {e.target ?? label("unknown")} · {fmt(e.at)}
                  </small>
                </div>
              ))}
            </section>
          </div>
          <div className="stack">
            <form
              className="panel stack"
              key={JSON.stringify(data.settings)}
              data-dirty={editing}
              onChange={() => setEditing(true)}
              onSubmit={async (e) => {
                e.preventDefault();
                const values = new FormData(e.currentTarget);
                const name = String(values.get("name")).trim();
                if (!name) return;
                if (
                  await perform(
                    "settings",
                    {
                      name,
                      timeZone: String(values.get("zone")),
                      accountLimit: values.get("limit")
                        ? Number(values.get("limit"))
                        : null,
                    },
                    "settings",
                    name,
                  )
                )
                  setEditing(false);
              }}
            >
              <div className="row">
                <Settings />
                <h2>{label("settings")}</h2>
              </div>
              <label>
                {t("entry.name")}
                <input
                  id="server-name"
                  name="name"
                  required
                  maxLength={80}
                  pattern=".*\S.*"
                  defaultValue={data.settings.name}
                />
              </label>
              <label>
                {label("zone")}
                <select
                  id="server-zone"
                  name="zone"
                  defaultValue={data.settings.timeZone}
                >
                  {Array.from(
                    new Set([
                      "UTC",
                      ...Intl.supportedValuesOf("timeZone"),
                      data.settings.timeZone,
                    ]),
                  ).map((zone) => (
                    <option key={zone} value={zone}>
                      {zone.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {label("limit")}
                <input
                  type="number"
                  name="limit"
                  id="server-limit"
                  min={data.accounts.length}
                  max={2147483647}
                  placeholder={label("unlimited")}
                  defaultValue={data.settings.accountLimit ?? ""}
                />
              </label>
              <small>{t("admin.used", { count: data.accounts.length })}</small>
              <Button
                id="server-save"
                type="submit"
                disabled={busy || !editing}
              >
                {label("saveSettings")}
              </Button>
            </form>
            <section className="panel stack">
              <div className="row">
                <Settings />
                <h2>{t("entry.policy")}</h2>
              </div>
              <select
                aria-label={t("entry.policy")}
                value={mode || data.mode}
                onChange={(e) => choose(e.target.value)}
              >
                {registration.options.map((k) => (
                  <option key={k} value={k}>
                    {t("entry." + k)}
                  </option>
                ))}
              </select>
              {data.mode === "invite" && mode && mode !== "invite" && (
                <p>{label("warning")}</p>
              )}
              <Button
                disabled={busy || !mode || mode === data.mode}
                onClick={() =>
                  perform("policy", { mode }, "policy", t("entry." + mode))
                }
              >
                {label("policy")}
              </Button>
            </section>
            {data.mode === "invite" && (
              <section className="panel stack">
                <div className="row">
                  <Ticket />
                  <h2>
                    {label("invites")} · {data.invites.length}
                  </h2>
                </div>
                <Button
                  disabled={busy}
                  onClick={() => perform("invites", {}, "invite", "")}
                >
                  {label("invite")}
                </Button>
                {token && (
                  <div className="profile-card stack" data-dirty="true">
                    <p>{label("token")}</p>
                    <code>{token}</code>
                    <Button variant="outline" onClick={() => reveal("")}>
                      {t("common.close")}
                    </Button>
                  </div>
                )}
                {data.invites.map((i) => (
                  <div key={i.id} className="session-row">
                    <small>
                      {i.id.slice(0, 8)} ·{" "}
                      {t("admin.expires", { date: fmt(i.expires) })}
                    </small>
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() =>
                        perform(
                          "invites",
                          { id: i.id },
                          "cancel",
                          i.id.slice(0, 8),
                        )
                      }
                    >
                      {label("cancel")}
                    </Button>
                  </div>
                ))}
              </section>
            )}
            <form
              className="panel stack"
              method="post"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fields = new FormData(form);
                if (
                  await perform(
                    "create",
                    {
                      login: String(fields.get("login")),
                      password: String(fields.get("password")),
                    },
                    "create",
                    "",
                  )
                ) {
                  form.reset();
                  select("all");
                  search("");
                }
              }}
            >
              <div className="row">
                <ShieldCheck />
                <h2>{label("create")}</h2>
              </div>
              <label>
                {t("auth.login")}
                <input
                  id="new-login"
                  name="login"
                  required
                  pattern={"[a-z0-9._\\-]{3,64}"}
                  autoComplete="off"
                />
              </label>
              <label>
                {t("auth.password")}
                <input
                  type="password"
                  name="password"
                  id="new-secret"
                  required
                  minLength={15}
                  maxLength={128}
                  autoComplete="new-password"
                />
              </label>
              <small>{t("entry.hint")}</small>
              <Button type="submit" disabled={busy}>
                {label("create")}
              </Button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
