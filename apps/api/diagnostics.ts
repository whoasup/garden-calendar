import { readFile, statfs } from "node:fs/promises";
import { createTransport } from "nodemailer";
import { z } from "zod";
import type { PoolClient } from "pg";
import { diagnostics } from "../../packages/contracts";
import { version } from "../../package.json";

const smtpConfig = z.strictObject({
  host: z
    .string()
    .trim()
    .min(1)
    .max(253)
    .regex(/^[a-zA-Z0-9.-]+$/),
  port: z.int().min(1).max(65535),
  security: z.enum(["tls", "starttls"]),
  user: z.string().min(1),
  password: z.string().min(1),
});
async function configuration() {
  const file = process.env.SMTP_CONFIG_FILE;
  if (!file) return "disabled";
  try {
    return smtpConfig.parse(JSON.parse(await readFile(file, "utf8")));
  } catch {
    return "invalid";
  }
}
export async function verifyMail() {
  const settings = await configuration();
  if (typeof settings === "string") return settings;
  const { host, port, user, password, security } = settings;
  try {
    const transport = createTransport({
      host,
      port,
      secure: security === "tls",
      requireTLS: security === "starttls",
      forceAuth: true,
      tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
      auth: { user, pass: password },
      connectionTimeout: 3500,
      greetingTimeout: 3500,
      socketTimeout: 5000,
      dnsTimeout: 3500,
      logger: false,
      debug: false,
    });
    try {
      await transport.verify();
      return "verified";
    } finally {
      transport.close();
    }
  } catch (error) {
    return error instanceof Error && "code" in error && error.code === "EAUTH"
      ? "authFailed"
      : "failed";
  }
}
async function storage() {
  try {
    const { blocks, bsize, bavail } = await statfs(process.cwd());
    if (!blocks || !bsize) return null;
    return { total: blocks * bsize, available: Math.max(0, bavail * bsize) };
  } catch {
    return null;
  }
}
export async function snapshot(c: PoolClient) {
  const start = performance.now();
  const { rows } =
    await c.query(`SELECT pg_database_size(current_database())::float8 AS "databaseBytes",
 count(*) FILTER (WHERE state='active')::int AS active,
 count(*) FILTER (WHERE state='pending')::int AS pending,
 count(*) FILTER (WHERE state='blocked')::int AS blocked FROM owner`);
  const queryMs = Math.round((performance.now() - start) * 10) / 10;
  const smtp = await configuration();
  return diagnostics.parse({
    ...rows[0],
    version,
    queryMs,
    storage: await storage(),
    smtp: typeof smtp === "string" ? smtp : "configured",
    rssBytes: process.memoryUsage().rss,
    uptimeSeconds: Math.floor(process.uptime()),
    checkedAt: new Date().toISOString(),
  });
}
