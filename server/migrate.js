import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, "migrations");

export async function runMigrations(config = {}) {
  const connectionString = config.connectionString ?? process.env.DATABASE_URL;
  if (connectionString && new URL(connectionString).password === "") {
    throw new Error("DATABASE_URL must include the PostgreSQL password.");
  }

  const client = new Client(
    connectionString
      ? { connectionString }
      : {
          host: config.host ?? process.env.DB_HOST ?? "127.0.0.1",
          port: Number(config.port ?? process.env.DB_PORT ?? 5432),
          user: config.user ?? process.env.DB_USER ?? "postgres",
          password: config.password ?? process.env.DB_PASSWORD ?? "",
          database: config.database ?? process.env.DB_NAME ?? "wishverse",
        },
  );

  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const { rows } = await client.query("SELECT filename FROM schema_migrations");
    const applied = new Set(rows.map((r) => r.filename));

    const entries = await fs.readdir(migrationsDir);
    const files = entries.filter((f) => f.endsWith(".sql")).sort();

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
      console.log(`Applied migration: ${file}`);
    }
    console.log("Migrations complete.");
  } finally {
    await client.end();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runMigrations().catch((err) => {
    console.error("Migration failed:", err.message);
    process.exit(1);
  });
}
