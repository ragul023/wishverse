import { Router } from "express";
import pool from "../db.js";
import { usernameSchema } from "../middleware/validation.js";

const router = Router();

function toIsoUtc(value) {
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

router.get("/profiles/:username", async (req, res) => {
  const parsed = usernameSchema.safeParse(req.params.username);
  if (!parsed.success) {
    return res.status(404).json({ error: "Profile not found" });
  }
  const username = parsed.data;

  try {
    const { rows: users } = await pool.query(
      `SELECT id, name, username, public_key, reveal_at, is_private, suspended
       FROM users
       WHERE username = $1`,
      [username],
    );
    const user = users[0];
    if (!user || user.suspended) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const { rows: countRows } = await pool.query(
      "SELECT COUNT(*)::int AS count FROM wishes WHERE recipient_id = $1 AND hidden = FALSE",
      [user.id],
    );

    const { rows: lanternRows } = await pool.query(
      `SELECT id, lantern_colour AS colour, lantern_shape AS shape
       FROM wishes
       WHERE recipient_id = $1 AND hidden = FALSE
       ORDER BY created_at DESC
       LIMIT 30`,
      [user.id],
    );

    return res.json({
      name: user.name,
      username: user.username,
      revealAt: toIsoUtc(user.reveal_at),
      count: Number(countRows[0]?.count ?? 0),
      isPrivate: Boolean(user.is_private),
      publicKey: user.public_key,
      lanterns: lanternRows.map((row) => ({
        id: row.id,
        colour: row.colour,
        shape: row.shape,
      })),
    });
  } catch {
    return res.status(500).json({ error: "Failed to load profile" });
  }
});

export default router;
