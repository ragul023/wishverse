import { Router } from "express";
import argon2 from "argon2";
import pool from "../db.js";
import { requireUser } from "../middleware/requireUser.js";
import { authLimiter } from "../middleware/rateLimits.js";
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  settingsSchema,
} from "../middleware/validation.js";

const router = Router();

function toIsoTimestamp(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "2027-01-01T00:00:00+05:30";
  }
  return date.toISOString();
}

function formatOwner(user) {
  return {
    name: user.name,
    username: user.username,
    keyBundle: {
      publicKey: user.public_key,
      wrappedPrivateKey: user.wrapped_private_key,
      keySalt: user.key_salt,
      keyIv: user.key_iv,
      recoveryWrappedKey: user.recovery_wrapped_key ?? null,
    },
  };
}

router.post("/register", authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid registration input" });
  }
  const {
    name,
    username,
    email,
    password,
    publicKey,
    wrappedPrivateKey,
    keySalt,
    keyIv,
    recoveryWrappedKey,
  } = parsed.data;

  try {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    const revealAt = toIsoTimestamp(
      process.env.DEFAULT_REVEAL_AT || "2027-01-01T00:00:00+05:30",
    );

    const { rows } = await pool.query(
      `INSERT INTO users
         (name, username, email, password_hash, public_key, wrapped_private_key,
          key_salt, key_iv, recovery_wrapped_key, reveal_at, blocked_senders)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
       RETURNING id`,
      [
        name,
        username,
        email,
        passwordHash,
        publicKey,
        wrappedPrivateKey,
        keySalt,
        keyIv,
        recoveryWrappedKey ?? null,
        revealAt,
        JSON.stringify([]),
      ],
    );

    const userId = rows[0].id;
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.userId = userId;

    return res.status(201).json({
      name,
      username,
      keyBundle: {
        publicKey,
        wrappedPrivateKey,
        keySalt,
        keyIv,
        recoveryWrappedKey: recoveryWrappedKey ?? null,
      },
    });
  } catch (err) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "Username or email is already in use" });
    }
    return res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid credentials" });
  }
  const { email, password } = parsed.data;

  try {
    const { rows } = await pool.query(
      `SELECT id, name, username, email, password_hash, public_key, wrapped_private_key,
              key_salt, key_iv, recovery_wrapped_key, suspended
       FROM users
       WHERE email = $1`,
      [email],
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const valid = await argon2.verify(user.password_hash, password);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    if (user.suspended) {
      return res.status(403).json({ error: "Account suspended" });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.userId = user.id;

    return res.json(formatOwner(user));
  } catch {
    return res.status(500).json({ error: "Login failed" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("wv.sid");
    res.status(204).end();
  });
});

router.get("/session", async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) {
    return res.json(null);
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, name, username, public_key, wrapped_private_key,
              key_salt, key_iv, recovery_wrapped_key, suspended
       FROM users
       WHERE id = $1`,
      [userId],
    );
    const user = rows[0];
    if (!user || user.suspended) {
      return res.json(null);
    }
    return res.json(formatOwner(user));
  } catch {
    return res.status(500).json({ error: "Failed to load session" });
  }
});

router.post("/account/password", requireUser, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid password change payload" });
  }
  const { currentPassword, newPassword, wrappedPrivateKey, keySalt, keyIv } = parsed.data;

  try {
    const { rows } = await pool.query("SELECT password_hash FROM users WHERE id = $1", [
      req.user.id,
    ]);
    const valid = rows[0] && (await argon2.verify(rows[0].password_hash, currentPassword));
    if (!valid) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }
    const newHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    await pool.query(
      `UPDATE users
       SET password_hash = $1, wrapped_private_key = $2, key_salt = $3, key_iv = $4
       WHERE id = $5`,
      [newHash, wrappedPrivateKey, keySalt, keyIv, req.user.id],
    );
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Failed to update password" });
  }
});

router.patch("/account/settings", requireUser, async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid settings" });
  }
  const isPrivate =
    parsed.data.isPrivate !== undefined ? Boolean(parsed.data.isPrivate) : Boolean(req.user.is_private);
  const currentBlocked = Array.isArray(req.user.blocked_senders)
    ? req.user.blocked_senders
    : JSON.parse(req.user.blocked_senders || "[]");
  const blockedSenders =
    parsed.data.blockedSenders !== undefined ? parsed.data.blockedSenders : currentBlocked;

  try {
    await pool.query(
      "UPDATE users SET is_private = $1, blocked_senders = $2::jsonb WHERE id = $3",
      [isPrivate, JSON.stringify(blockedSenders), req.user.id],
    );
    return res.json({
      isPrivate,
      blockedSenders,
    });
  } catch {
    return res.status(500).json({ error: "Failed to update settings" });
  }
});

export default router;
