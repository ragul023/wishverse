import { Router } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import argon2 from "argon2";
import { authenticator } from "otplib";
import pool from "../db.js";
import {
  adminIpAllowlist,
  requireAdmin,
  ensureCsrfToken,
  requireCsrf,
} from "../middleware/requireAdmin.js";
import { adminLoginLimiter } from "../middleware/rateLimits.js";
import {
  adminLoginSchema,
  adminReportStatusSchema,
  uuidSchema,
} from "../middleware/validation.js";

const router = Router();

// Temporary per-username lockout after repeated failed admin logins
const failedLogins = new Map();
const MAX_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function isLocked(username) {
  const entry = failedLogins.get(username);
  if (!entry) return false;
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) return true;
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) {
    failedLogins.delete(username);
  }
  return false;
}

function recordFailure(username) {
  const entry = failedLogins.get(username) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILURES) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS;
  }
  failedLogins.set(username, entry);
}

function getClientIp(req) {
  return (req.ip || req.socket?.remoteAddress || "").slice(0, 64);
}

async function audit(adminId, action, target, ip) {
  try {
    await pool.query(
      "INSERT INTO audit_log (admin_id, action, target, ip) VALUES ($1, $2, $3, $4)",
      [adminId ?? null, action, target ?? null, ip ?? null],
    );
  } catch {
    // Do not leak internal errors on audit write failure
  }
}

router.use(adminIpAllowlist);

router.get("/csrf", (req, res) => {
  res.json({ csrfToken: ensureCsrfToken(req) });
});

router.post("/login", adminLoginLimiter, async (req, res) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid admin login credentials" });
  }
  const { username, password, totp } = parsed.data;
  const ip = getClientIp(req);

  if (isLocked(username)) {
    await audit(null, "admin.login_locked", username, ip);
    return res.status(429).json({ error: "Account temporarily locked. Try again later." });
  }

  try {
    const { rows } = await pool.query(
      "SELECT id, username, password_hash, totp_secret FROM admins WHERE username = $1",
      [username],
    );
    const admin = rows[0];
    if (!admin) {
      recordFailure(username);
      await audit(null, "admin.login_failed", username, ip);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const passwordOk = await argon2.verify(admin.password_hash, password);
    const totpOk = passwordOk && authenticator.verify({ token: totp, secret: admin.totp_secret });
    if (!passwordOk || !totpOk) {
      recordFailure(username);
      await audit(admin.id, "admin.login_failed", username, ip);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    failedLogins.delete(username);
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.adminId = admin.id;
    req.session.adminUsername = admin.username;
    req.session.adminLastActivity = Date.now();
    const csrfToken = ensureCsrfToken(req);

    await audit(admin.id, "admin.login_success", username, ip);
    return res.json({ username: admin.username, csrfToken });
  } catch {
    return res.status(500).json({ error: "Admin login failed" });
  }
});

router.post("/logout", requireAdmin, requireCsrf, async (req, res) => {
  await audit(req.adminId, "admin.logout", req.session.adminUsername, getClientIp(req));
  req.session.destroy(() => {
    res.clearCookie("wv.sid");
    res.status(204).end();
  });
});

router.get("/me", requireAdmin, (req, res) => {
  res.json({
    username: req.session.adminUsername,
    csrfToken: ensureCsrfToken(req),
  });
});

router.get("/stats", requireAdmin, async (_req, res) => {
  try {
    const { rows: [userStats] } = await pool.query(
      "SELECT COUNT(*)::int AS users, COUNT(*) FILTER (WHERE suspended)::int AS suspended FROM users",
    );
    const { rows: [wishStats] } = await pool.query(
      "SELECT COUNT(*)::int AS wishes, COUNT(*) FILTER (WHERE opened)::int AS opened FROM wishes",
    );
    const { rows: [reportStats] } = await pool.query(
      "SELECT COUNT(*)::int AS reports, COUNT(*) FILTER (WHERE status = 'open')::int AS \"openReports\" FROM reports",
    );
    return res.json({
      users: Number(userStats?.users ?? 0),
      suspended: Number(userStats?.suspended ?? 0),
      wishes: Number(wishStats?.wishes ?? 0),
      opened: Number(wishStats?.opened ?? 0),
      reports: Number(reportStats?.reports ?? 0),
      openReports: Number(reportStats?.openReports ?? 0),
    });
  } catch {
    return res.status(500).json({ error: "Failed to load statistics" });
  }
});

router.get("/users", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.username, u.created_at AS "createdAt", u.reveal_at AS "revealAt",
              u.is_private AS "isPrivate", u.suspended,
              COUNT(w.id)::int AS "wishCount"
       FROM users u
       LEFT JOIN wishes w ON w.recipient_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT 500`,
    );
    return res.json(
      rows.map((r) => ({
        id: Number(r.id),
        name: r.name,
        username: r.username,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        revealAt: r.revealAt instanceof Date ? r.revealAt.toISOString() : r.revealAt,
        isPrivate: Boolean(r.isPrivate),
        suspended: Boolean(r.suspended),
        wishCount: Number(r.wishCount ?? 0),
      })),
    );
  } catch {
    return res.status(500).json({ error: "Failed to load users" });
  }
});

router.post("/users/:id/suspend", requireAdmin, requireCsrf, async (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: "Invalid user id" });
  }
  try {
    const result = await pool.query("UPDATE users SET suspended = TRUE WHERE id = $1", [userId]);
    if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });
    await audit(req.adminId, "user.suspend", String(userId), getClientIp(req));
    return res.json({ id: userId, suspended: true });
  } catch {
    return res.status(500).json({ error: "Failed to suspend user" });
  }
});

router.post("/users/:id/restore", requireAdmin, requireCsrf, async (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: "Invalid user id" });
  }
  try {
    const result = await pool.query("UPDATE users SET suspended = FALSE WHERE id = $1", [userId]);
    if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });
    await audit(req.adminId, "user.restore", String(userId), getClientIp(req));
    return res.json({ id: userId, suspended: false });
  } catch {
    return res.status(500).json({ error: "Failed to restore user" });
  }
});

// Admins can see ONLY metadata. NEVER select ciphertext, iv, ephemeral_public_key, clue, or reply.
router.get("/wishes", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT w.id, u.username AS "recipientUsername", w.sender_name AS "senderName",
              w.created_at AS "createdAt", w.float_type AS "floatType", w.opened,
              COUNT(r.id)::int AS "reportCount"
       FROM wishes w
       JOIN users u ON u.id = w.recipient_id
       LEFT JOIN reports r ON r.wish_id = w.id
       GROUP BY w.id, u.username
       ORDER BY w.created_at DESC
       LIMIT 500`,
    );
    return res.json(
      rows.map((r) => ({
        id: r.id,
        recipientUsername: r.recipientUsername,
        senderName: r.senderName,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        floatType: r.floatType ?? "Lantern",
        opened: Boolean(r.opened),
        reported: Number(r.reportCount ?? 0) > 0,
      })),
    );
  } catch {
    return res.status(500).json({ error: "Failed to load wishes" });
  }
});

router.delete("/wishes/:id", requireAdmin, requireCsrf, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({ error: "Invalid wish id" });
  }
  const wishId = idParsed.data;
  const uploadRoot = path.resolve(process.env.UPLOAD_DIR || "./uploads");
  try {
    const { rows: mediaRows } = await pool.query(
      "SELECT file_path FROM wish_media WHERE wish_id = $1",
      [wishId],
    );
    const result = await pool.query("DELETE FROM wishes WHERE id = $1", [wishId]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Wish not found" });

    for (const m of mediaRows) {
      const resolved = path.resolve(m.file_path);
      if (resolved.startsWith(uploadRoot + path.sep)) {
        await fs.unlink(resolved).catch(() => {});
      }
    }
    await audit(req.adminId, "wish.delete", wishId, getClientIp(req));
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Failed to delete wish" });
  }
});

router.get("/reports", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.id, r.wish_id AS "wishId", r.reason, r.attached_plaintext AS "attachedPlaintext",
              r.status, r.created_at AS "createdAt",
              u.username AS "recipientUsername", w.sender_name AS "senderName"
       FROM reports r
       JOIN wishes w ON w.id = r.wish_id
       JOIN users u ON u.id = w.recipient_id
       ORDER BY r.created_at DESC
       LIMIT 500`,
    );
    return res.json(
      rows.map((r) => ({
        id: Number(r.id),
        wishId: r.wishId,
        reason: r.reason,
        attachedPlaintext: r.attachedPlaintext ?? null,
        status: r.status,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        recipientUsername: r.recipientUsername,
        senderName: r.senderName,
      })),
    );
  } catch {
    return res.status(500).json({ error: "Failed to load reports" });
  }
});

router.post("/reports/:id/resolve", requireAdmin, requireCsrf, async (req, res) => {
  const reportId = Number(req.params.id);
  if (!Number.isInteger(reportId) || reportId <= 0) {
    return res.status(400).json({ error: "Invalid report id" });
  }
  const parsed = adminReportStatusSchema.safeParse(req.body ?? { status: "resolved" });
  if (!parsed.success) {
    return res.status(422).json({ error: "Invalid report status" });
  }
  try {
    const result = await pool.query("UPDATE reports SET status = $1 WHERE id = $2", [
      parsed.data.status,
      reportId,
    ]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Report not found" });
    await audit(req.adminId, `report.${parsed.data.status}`, String(reportId), getClientIp(req));
    return res.json({ id: reportId, status: parsed.data.status });
  } catch {
    return res.status(500).json({ error: "Failed to update report" });
  }
});

router.get("/audit", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT l.id, l.admin_id AS "adminId", a.username AS "adminUsername",
              l.action, l.target, l.ip, l.created_at AS "createdAt"
       FROM audit_log l
       LEFT JOIN admins a ON a.id = l.admin_id
       ORDER BY l.created_at DESC
       LIMIT 200`,
    );
    return res.json(
      rows.map((r) => ({
        id: Number(r.id),
        adminId: r.adminId ? Number(r.adminId) : null,
        adminUsername: r.adminUsername ?? null,
        action: r.action,
        target: r.target ?? null,
        ip: r.ip ?? null,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
      })),
    );
  } catch {
    return res.status(500).json({ error: "Failed to load audit log" });
  }
});

export default router;
