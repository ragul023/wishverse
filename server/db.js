import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

export function createPool(overrides = {}) {
  const connectionString = overrides.connectionString ?? process.env.DATABASE_URL;
  if (connectionString) {
    return new Pool({
      connectionString,
      max: 10,
    });
  }
  return new Pool({
    host: overrides.host ?? process.env.DB_HOST ?? "127.0.0.1",
    port: Number(overrides.port ?? process.env.DB_PORT ?? 5432),
    user: overrides.user ?? process.env.DB_USER ?? "postgres",
    password: overrides.password ?? process.env.DB_PASSWORD ?? "",
    database: overrides.database ?? process.env.DB_NAME ?? "wishverse",
    max: 10,
  });
}

const pool = createPool();

export default pool;
