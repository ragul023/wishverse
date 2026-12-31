import pool from "../db.js";

export async function requireUser(req, res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, name, username, email, public_key, wrapped_private_key, key_salt, key_iv,
              recovery_wrapped_key, reveal_at, is_private, blocked_senders, suspended
       FROM users
       WHERE id = $1`,
      [userId],
    );
    const user = rows[0];
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: "Authentication required" });
    }
    if (user.suspended) {
      req.session.destroy(() => {});
      return res.status(403).json({ error: "Account suspended" });
    }
    req.user = user;
    next();
  } catch {
    return res.status(500).json({ error: "Internal server error" });
  }
}
