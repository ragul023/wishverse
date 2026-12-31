import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import cors from "cors";
import pool from "./db.js";
import authRoutes from "./routes/auth.js";
import profileRoutes from "./routes/profiles.js";
import wishRoutes from "./routes/wishes.js";
import inboxRoutes from "./routes/inbox.js";
import adminRoutes from "./routes/admin.js";

const PgSession = connectPgSimple(session);

export function createApp({ sessionStore } = {}) {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  const clientOrigin = (process.env.CLIENT_ORIGIN || "http://localhost:8443").replace(/\/$/, "");
  const sessionSecret = process.env.SESSION_SECRET;

  if (isProd && (!sessionSecret || sessionSecret.length < 32)) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters in production.");
  }

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: "same-site" },
      hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    }),
  );

  app.use(
    cors({
      origin: clientOrigin,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-CSRF-Token"],
    }),
  );

  app.use(express.json({ limit: "64kb" }));

  const store =
    sessionStore ??
    new PgSession({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    });

  app.use(
    session({
      name: "wv.sid",
      secret: sessionSecret || "dev-only-change-this-secret-before-production",
      store,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        secure: isProd,
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000,
      },
    }),
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api", authRoutes);
  app.use("/api", profileRoutes);
  app.use("/api", wishRoutes);
  app.use("/api", inboxRoutes);
  app.use("/api/admin", adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Never log request bodies, ciphertext, keys, or passwords.
  app.use((err, _req, res, _next) => {
    if (err?.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "File exceeds 5 MB limit" });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Payload too large" });
    }
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Malformed JSON" });
    }
    console.error("Unhandled server error:", err?.name || "Error");
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`WishVerse server listening on port ${port}`);
  });
}
