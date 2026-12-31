import crypto from "node:crypto";

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

export function parseAdminAllowlist() {
  const raw = process.env.ADMIN_IP_ALLOWLIST || "";
  return raw
    .split(",")
    .map((ip) => ip.trim())
    .filter(Boolean);
}

export function adminIpAllowlist(req, res, next) {
  const allowlist = parseAdminAllowlist();
  if (allowlist.length === 0) return next();

  const clientIp = req.ip || req.socket?.remoteAddress || "";
  const normalized = clientIp.replace(/^::ffff:/, "");
  if (allowlist.includes(clientIp) || allowlist.includes(normalized)) {
    return next();
  }
  return res.status(403).json({ error: "Forbidden" });
}

export function requireAdmin(req, res, next) {
  const adminId = req.session?.adminId;
  if (!adminId) {
    return res.status(403).json({ error: "Admin access required" });
  }

  const lastActivity = Number(req.session.adminLastActivity || 0);
  if (!lastActivity || Date.now() - lastActivity > IDLE_TIMEOUT_MS) {
    req.session.destroy(() => {});
    return res.status(403).json({ error: "Admin session expired" });
  }

  req.session.adminLastActivity = Date.now();
  req.adminId = adminId;
  next();
}

export function ensureCsrfToken(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  return req.session.csrfToken;
}

export function requireCsrf(req, res, next) {
  const expected = req.session?.csrfToken;
  const provided = req.get("x-csrf-token") || req.body?._csrf;
  if (
    !expected ||
    !provided ||
    typeof provided !== "string" ||
    provided.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  ) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }
  next();
}
