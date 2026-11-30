import type { RequestHandler } from "express";
import { performance } from "node:perf_hooks";
import type { Logger } from "typeorm";
import logger from "./logger";

const REPORT_INTERVAL_MS = 60_000;
const MAX_HTTP_SERIES = 200;

interface Metrics {
  count: number;
  errors: number;
  timeouts: number;
  aborted: number;
  durationMs: number;
  maxMs: number;
}

const httpMetrics = new Map<string, Metrics>();
const databaseMetrics = new Map<string, Metrics>();

function record(
  metrics: Map<string, Metrics>,
  key: string,
  durationMs: number,
  outcome: "ok" | "error" | "timeout" | "aborted"
): void {
  let entry = metrics.get(key);
  if (!entry) {
    entry = {
      count: 0,
      errors: 0,
      timeouts: 0,
      aborted: 0,
      durationMs: 0,
      maxMs: 0,
    };
    metrics.set(key, entry);
  }
  entry.count += 1;
  entry.durationMs += durationMs;
  entry.maxMs = Math.max(entry.maxMs, durationMs);
  if (outcome === "error" || outcome === "timeout") entry.errors += 1;
  if (outcome === "timeout") entry.timeouts += 1;
  if (outcome === "aborted") entry.aborted += 1;
}

export const measureApiRequest: RequestHandler = (req, res, next) => {
  const startedAt = performance.now();

  res.once("close", () => {
    const path: unknown = req.route?.path;
    const route = typeof path === "string" ? path : "(unmatched)";
    const key = `${req.method} ${route}`;
    const metricKey =
      httpMetrics.has(key) || httpMetrics.size < MAX_HTTP_SERIES
        ? key
        : "(other)";
    let outcome: "ok" | "error" | "timeout" | "aborted" = "ok";
    if (!res.writableFinished) outcome = "aborted";
    else if (res.statusCode === 408 || res.statusCode === 504)
      outcome = "timeout";
    else if (res.statusCode >= 500) outcome = "error";

    record(httpMetrics, metricKey, performance.now() - startedAt, outcome);
  });

  next();
};

export function recordMongoCommand(durationMs: number, failed: boolean): void {
  record(databaseMetrics, "mongo-command", durationMs, failed ? "error" : "ok");
}

export const postgresPerformanceLogger: Logger = {
  logQuery() {},
  logSchemaBuild() {},
  logMigration() {},
  log() {},
  logQueryError() {
    record(databaseMetrics, "postgres-query-error", 0, "error");
  },
  logQuerySlow(durationMs) {
    record(databaseMetrics, "postgres-query-slow", durationMs, "ok");
  },
};

function flush(metrics: Map<string, Metrics>, source: string): void {
  for (const [name, entry] of metrics) {
    logger.info(
      `[performance] ${JSON.stringify({
        source,
        name,
        count: entry.count,
        errors: entry.errors,
        timeouts: entry.timeouts,
        aborted: entry.aborted,
        avgMs: Math.round(entry.durationMs / entry.count),
        maxMs: Math.round(entry.maxMs),
      })}`
    );
  }
  metrics.clear();
}

export function startPerformanceReporting(): void {
  const timer = setInterval(() => {
    flush(httpMetrics, "api");
    flush(databaseMetrics, "database");
  }, REPORT_INTERVAL_MS);
  timer.unref();
}
