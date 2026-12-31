import test from "node:test";
import assert from "node:assert/strict";
import { runMigrations } from "../migrate.js";

test("migration reports a missing DATABASE_URL password before connecting", async () => {
  await assert.rejects(
    runMigrations({ connectionString: "postgresql://wishverse@127.0.0.1:5432/wishverse" }),
    {
      message: "DATABASE_URL must include the PostgreSQL password.",
    },
  );
});
