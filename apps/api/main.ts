import { exportRoutes } from "./exports";
import { administration } from "./administration";
import { randomUUID } from "node:crypto";
import { watering } from "./watering";
import { plants } from "./plants";
import { catalog } from "./catalog";
import { auth, errors } from "./auth";
import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Express } from "express";
import express from "express";
import { pool } from "./core";
@Module({})
class ApiModule {}
export async function application(db = pool()) {
  const app = await NestFactory.create(ApiModule, {
    logger: false,
    bodyParser: false,
  });
  const http: Express = app.getHttpAdapter().getInstance();
  http.disable("x-powered-by");
  http.use((req, res, next) => {
    const requestId = randomUUID();
    res.setHeader("X-Request-Id", requestId);
    if (process.env.NODE_ENV === "production") {
      const start = performance.now();
      res.once("finish", () => {
        // Express supplies the registered template. Never fall back to the raw URL.
        console.info(
          JSON.stringify({
            requestId,
            route: req.route?.path ?? "unmatched",
            method: req.method,
            status: res.statusCode,
            elapsedMs: Math.round(performance.now() - start),
          }),
        );
      });
    }
    next();
  });
  http.use(express.json({ limit: "128kb" }));
  http.get("/api/v1/health/live", (_req, res) => {
    res.json({ ok: true });
  });
  http.get("/api/v1/health/ready", async (_req, res) => {
    try {
      const probe = { text: "SELECT 1", query_timeout: 1900 };
      await db.query(probe);
      res.json({ ok: true });
    } catch {
      res.status(503).json({ ok: false });
    }
  });
  if (process.env.NODE_ENV === "production") http.set("trust proxy", 1);
  auth(http, db);
  exportRoutes(http, db);
  administration(http, db);
  catalog(http, db);
  plants(http, db);
  watering(http, db);
  http.use(errors);
  await app.init();
  return app;
}
if (require.main === module)
  application().then((app) =>
    app.listen(Number(process.env.PORT || 3001), "0.0.0.0"),
  );
