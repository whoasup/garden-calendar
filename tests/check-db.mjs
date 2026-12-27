const url = new URL(process.env.DATABASE_URL);
if (
  process.env.DATABASE_URL_FILE ||
  process.env.MIGRATION_DATABASE_URL_FILE ||
  process.env.NODE_ENV === "production" ||
  !["127.0.0.1", "localhost"].includes(url.hostname) ||
  url.pathname !== "/garden_test" ||
  url.search ||
  url.hash
)
  throw Error(
    "Use a disposable local garden_test with no connection overrides",
  );
