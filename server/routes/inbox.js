import { Router } from "express";
import pool from "../db.js";
import { requireUser } from "../middleware/requireUser.js";

const router = Router();

function toIsoUtc(value) {
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

router.get("/inbox", requireUser, async (req, res) => {
  try {
    const { rows: statusRows } = await pool.query(
      "SELECT reveal_at, (reveal_at <= NOW()) AS unlocked FROM users WHERE id = $1",
      [req.user.id],
    );
    const status = statusRows[0];
    const unlocked = Boolean(status?.unlocked);

    // Strictly sealed metadata only: NEVER select ciphertext, iv, ephemeral_public_key, sender_name, or clue.
    const { rows } = await pool.query(
      `SELECT id, lantern_colour AS colour, lantern_shape AS shape,
              float_type AS "floatType", seal, hidden
       FROM wishes
       WHERE recipient_id = $1
       ORDER BY created_at DESC`,
      [req.user.id],
    );

    const lanterns = [];
    const hidden = [];
    for (const row of rows) {
      const light = {
        id: row.id,
        colour: row.colour,
        shape: row.shape,
        ...(row.floatType ? { float: row.floatType } : {}),
        ...(row.seal ? { seal: row.seal } : {}),
      };
      if (row.hidden) {
        hidden.push(light);
      } else {
        lanterns.push(light);
      }
    }

    return res.json({
      revealAt: toIsoUtc(status.reveal_at),
      unlocked,
      count: lanterns.length,
      lanterns,
      hidden,
    });
  } catch {
    return res.status(500).json({ error: "Failed to load inbox" });
  }
});

router.get("/favourites", requireUser, async (req, res) => {
  try {
    const { rows: statusRows } = await pool.query(
      "SELECT (reveal_at <= NOW()) AS unlocked FROM users WHERE id = $1",
      [req.user.id],
    );
    if (!statusRows[0]?.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }

    const { rows } = await pool.query(
      `SELECT id, sender_name, has_clue, clue, identified, guess_attempts,
              float_type, seal, lantern_colour, lantern_shape,
              ciphertext, iv, ephemeral_public_key, favourite, hidden, reaction, reply
       FROM wishes
       WHERE recipient_id = $1 AND favourite = TRUE AND hidden = FALSE
       ORDER BY created_at DESC`,
      [req.user.id],
    );

    const items = [];
    for (const row of rows) {
      const { rows: mediaRows } = await pool.query(
        "SELECT id, kind, iv, size, mime_type, seconds FROM wish_media WHERE wish_id = $1",
        [row.id],
      );
      const showName = !row.has_clue || Boolean(row.identified);
      items.push({
        id: row.id,
        colour: row.lantern_colour,
        shape: row.lantern_shape,
        float: row.float_type ?? undefined,
        seal: row.seal ?? undefined,
        ciphertext: Buffer.isBuffer(row.ciphertext)
          ? row.ciphertext.toString("base64")
          : String(row.ciphertext),
        iv: row.iv,
        ephemeralPublicKey: row.ephemeral_public_key,
        hasClue: Boolean(row.has_clue),
        clue: row.clue ?? undefined,
        identified: Boolean(row.identified),
        attempts: Number(row.guess_attempts ?? 0),
        ...(showName ? { name: row.sender_name } : {}),
        favourite: Boolean(row.favourite),
        hidden: Boolean(row.hidden),
        reaction: row.reaction ?? undefined,
        reply: row.reply ?? undefined,
        media: mediaRows.map((m) => ({
          id: m.id,
          kind: m.kind,
          iv: m.iv,
          size: Number(m.size),
          mimeType: m.mime_type,
          seconds: m.seconds !== null ? Number(m.seconds) : undefined,
          url: `/wishes/${encodeURIComponent(row.id)}/media/${encodeURIComponent(m.id)}`,
        })),
      });
    }

    return res.json(items);
  } catch {
    return res.status(500).json({ error: "Failed to load favourites" });
  }
});

export default router;
