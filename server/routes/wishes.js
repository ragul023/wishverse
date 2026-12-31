import { Router } from "express";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import pool from "../db.js";
import { requireUser } from "../middleware/requireUser.js";
import { sendWishLimiter } from "../middleware/rateLimits.js";
import {
  MAX_CIPHERTEXT_BYTES,
  MAX_MEDIA_BYTES,
  usernameSchema,
  encryptedWishSchema,
  identifySchema,
  updateWishSchema,
  reportSchema,
  uuidSchema,
} from "../middleware/validation.js";

const router = Router();

function getUploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || "./uploads");
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MEDIA_BYTES,
    files: 2,
    fieldSize: 1024 * 1024, // 1 MB for base64 ciphertext fields
  },
});

function parseBlockedSenders(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function formatWishEnvelope(row, mediaRows) {
  const showName = !row.has_clue || Boolean(row.identified);
  const envelope = {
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
  };
  if (showName) {
    envelope.name = row.sender_name;
  }
  return envelope;
}

async function fetchOwnedWish(wishId, userId) {
  const { rows } = await pool.query(
    `SELECT w.id, w.recipient_id, w.sender_name, w.has_clue, w.clue, w.identified,
            w.guess_attempts, w.float_type, w.seal, w.lantern_colour, w.lantern_shape,
            w.ciphertext, w.iv, w.ephemeral_public_key, w.opened, w.favourite, w.hidden,
            w.reaction, w.reply, w.created_at,
            (u.reveal_at <= NOW()) AS unlocked
     FROM wishes w
     JOIN users u ON u.id = w.recipient_id
     WHERE w.id = $1 AND w.recipient_id = $2`,
    [wishId, userId],
  );
  return rows[0] || null;
}

async function fetchWishMedia(wishId) {
  const { rows } = await pool.query(
    `SELECT id, kind, iv, size, mime_type, seconds
     FROM wish_media
     WHERE wish_id = $1`,
    [wishId],
  );
  return rows;
}

async function deleteMediaFiles(filePaths) {
  const uploadRoot = getUploadDir();
  for (const filePath of filePaths) {
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(uploadRoot + path.sep)) continue;
    await fs.unlink(resolved).catch(() => {});
  }
}

router.post(
  "/profiles/:username/wishes",
  sendWishLimiter,
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "voice", maxCount: 1 },
  ]),
  async (req, res) => {
    const userParsed = usernameSchema.safeParse(req.params.username);
    if (!userParsed.success) {
      return res.status(404).json({ error: "Profile not found" });
    }
    const bodyParsed = encryptedWishSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      return res.status(422).json({ error: "Invalid encrypted wish payload" });
    }

    const {
      senderName,
      clue,
      colour,
      shape,
      floatType,
      seal,
      ciphertext,
      iv,
      ephemeralPublicKey,
      photoIv,
      voiceIv,
      seconds,
    } = bodyParsed.data;

    const ciphertextBuffer = Buffer.from(ciphertext, "base64");
    if (ciphertextBuffer.byteLength === 0 || ciphertextBuffer.byteLength > MAX_CIPHERTEXT_BYTES) {
      return res.status(413).json({ error: "Ciphertext exceeds 500 KB limit" });
    }

    const files = req.files || {};
    const photoFile = files.photo?.[0];
    const voiceFile = files.voice?.[0];
    if (photoFile && !photoIv) {
      return res.status(422).json({ error: "Missing IV for encrypted photo" });
    }
    if (voiceFile && !voiceIv) {
      return res.status(422).json({ error: "Missing IV for encrypted voice note" });
    }

    const writtenPaths = [];
    try {
      const { rows: users } = await pool.query(
        "SELECT id, is_private, blocked_senders, suspended FROM users WHERE username = $1",
        [userParsed.data],
      );
      const recipient = users[0];
      if (!recipient || recipient.suspended) {
        return res.status(404).json({ error: "Profile not found" });
      }
      if (recipient.is_private) {
        return res.status(403).json({ error: "This lake is private and not accepting wishes" });
      }

      const blocked = parseBlockedSenders(recipient.blocked_senders).map((s) =>
        String(s).trim().toLowerCase(),
      );
      if (blocked.includes(senderName.trim().toLowerCase())) {
        return res.status(403).json({ error: "Unable to deliver wish to this recipient" });
      }

      const wishId = crypto.randomUUID();
      const hasClue = Boolean(clue && clue.trim().length > 0);
      const normalizedClue = hasClue ? clue.trim() : null;

      await pool.query(
        `INSERT INTO wishes
           (id, recipient_id, sender_name, has_clue, clue, identified, guess_attempts,
            float_type, seal, lantern_colour, lantern_shape, ciphertext, iv, ephemeral_public_key)
         VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9, $10, $11, $12, $13)`,
        [
          wishId,
          recipient.id,
          senderName,
          hasClue,
          normalizedClue,
          !hasClue,
          floatType ?? null,
          seal ?? null,
          colour,
          shape,
          ciphertextBuffer,
          iv,
          ephemeralPublicKey,
        ],
      );

      const uploadRoot = getUploadDir();
      if (photoFile || voiceFile) {
        await fs.mkdir(uploadRoot, { recursive: true });
      }

      if (photoFile) {
        const mediaId = crypto.randomUUID();
        const filePath = path.join(uploadRoot, `${mediaId}.enc`);
        await fs.writeFile(filePath, photoFile.buffer, { mode: 0o600 });
        writtenPaths.push(filePath);
        await pool.query(
          `INSERT INTO wish_media (id, wish_id, kind, file_path, iv, size, mime_type)
           VALUES ($1, $2, 'photo', $3, $4, $5, $6)`,
          [mediaId, wishId, filePath, photoIv, photoFile.size, photoFile.mimetype || "image/jpeg"],
        );
      }

      if (voiceFile) {
        const mediaId = crypto.randomUUID();
        const filePath = path.join(uploadRoot, `${mediaId}.enc`);
        await fs.writeFile(filePath, voiceFile.buffer, { mode: 0o600 });
        writtenPaths.push(filePath);
        await pool.query(
          `INSERT INTO wish_media (id, wish_id, kind, file_path, iv, size, mime_type, seconds)
           VALUES ($1, $2, 'voice', $3, $4, $5, $6, $7)`,
          [
            mediaId,
            wishId,
            filePath,
            voiceIv,
            voiceFile.size,
            voiceFile.mimetype || "audio/webm",
            seconds ?? null,
          ],
        );
      }

      return res.status(201).json({ id: wishId, colour, shape });
    } catch {
      await deleteMediaFiles(writtenPaths);
      return res.status(500).json({ error: "Failed to save wish" });
    }
  },
);

async function handleGetWish(req, res, markOpened) {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(404).json({ error: "Wish not found" });
  }
  try {
    const wish = await fetchOwnedWish(idParsed.data, req.user.id);
    if (!wish) {
      return res.status(404).json({ error: "Wish not found" });
    }
    if (!wish.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }
    if (markOpened && !wish.opened) {
      await pool.query("UPDATE wishes SET opened = TRUE WHERE id = $1 AND recipient_id = $2", [
        wish.id,
        req.user.id,
      ]);
      wish.opened = true;
    }
    const mediaRows = await fetchWishMedia(wish.id);
    return res.json(formatWishEnvelope(wish, mediaRows));
  } catch {
    return res.status(500).json({ error: "Failed to load wish" });
  }
}

router.get("/wishes/:id", requireUser, (req, res) => handleGetWish(req, res, false));
router.post("/wishes/:id/open", requireUser, (req, res) => handleGetWish(req, res, true));

router.get("/wishes/:id/media/:mediaId", requireUser, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  const mediaParsed = uuidSchema.safeParse(req.params.mediaId);
  if (!idParsed.success || !mediaParsed.success) {
    return res.status(404).json({ error: "Media not found" });
  }
  try {
    const { rows } = await pool.query(
      `SELECT m.file_path, m.size, (u.reveal_at <= NOW()) AS unlocked
       FROM wish_media m
       JOIN wishes w ON w.id = m.wish_id
       JOIN users u ON u.id = w.recipient_id
       WHERE m.id = $1 AND m.wish_id = $2 AND w.recipient_id = $3`,
      [mediaParsed.data, idParsed.data, req.user.id],
    );
    const media = rows[0];
    if (!media) {
      return res.status(404).json({ error: "Media not found" });
    }
    if (!media.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }
    const uploadRoot = getUploadDir();
    const resolved = path.resolve(media.file_path);
    if (!resolved.startsWith(uploadRoot + path.sep)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const data = await fs.readFile(resolved);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    return res.send(data);
  } catch {
    return res.status(404).json({ error: "Media not found" });
  }
});

router.post("/wishes/:id/identify", requireUser, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(404).json({ error: "Wish not found" });
  }
  const bodyParsed = identifySchema.safeParse(req.body ?? {});
  if (!bodyParsed.success) {
    return res.status(422).json({ error: "Invalid guess" });
  }

  try {
    const wish = await fetchOwnedWish(idParsed.data, req.user.id);
    if (!wish) {
      return res.status(404).json({ error: "Wish not found" });
    }
    if (!wish.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }
    if (wish.identified || !wish.has_clue) {
      return res.json({ name: wish.sender_name, attempts: Number(wish.guess_attempts) });
    }

    const guess = bodyParsed.data.guess?.trim();
    if (!guess) {
      await pool.query("UPDATE wishes SET identified = TRUE WHERE id = $1 AND recipient_id = $2", [
        wish.id,
        req.user.id,
      ]);
      return res.json({ name: wish.sender_name, attempts: Number(wish.guess_attempts) });
    }

    const attempts = Number(wish.guess_attempts ?? 0);
    if (attempts >= 3) {
      return res.status(429).json({
        error: "Maximum guess attempts reached",
        name: null,
        attempts: 3,
      });
    }

    const matched = guess.toLowerCase() === wish.sender_name.trim().toLowerCase();
    const nextAttempts = attempts + 1;
    if (matched) {
      await pool.query(
        "UPDATE wishes SET identified = TRUE, guess_attempts = $1 WHERE id = $2 AND recipient_id = $3",
        [nextAttempts, wish.id, req.user.id],
      );
      return res.json({ name: wish.sender_name, attempts: nextAttempts });
    }

    await pool.query(
      "UPDATE wishes SET guess_attempts = $1 WHERE id = $2 AND recipient_id = $3",
      [nextAttempts, wish.id, req.user.id],
    );
    return res.json({ name: null, attempts: nextAttempts });
  } catch {
    return res.status(500).json({ error: "Failed to identify sender" });
  }
});

router.patch("/wishes/:id", requireUser, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(404).json({ error: "Wish not found" });
  }
  const bodyParsed = updateWishSchema.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(422).json({ error: "Invalid update" });
  }

  try {
    const wish = await fetchOwnedWish(idParsed.data, req.user.id);
    if (!wish) {
      return res.status(404).json({ error: "Wish not found" });
    }
    if (!wish.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }

    const favourite =
      bodyParsed.data.favourite !== undefined
        ? Boolean(bodyParsed.data.favourite)
        : Boolean(wish.favourite);
    const hidden =
      bodyParsed.data.hidden !== undefined ? Boolean(bodyParsed.data.hidden) : Boolean(wish.hidden);
    const reaction =
      bodyParsed.data.reaction !== undefined ? bodyParsed.data.reaction || null : wish.reaction;
    const reply =
      bodyParsed.data.reply !== undefined ? bodyParsed.data.reply.trim() || null : wish.reply;

    await pool.query(
      `UPDATE wishes
       SET favourite = $1, hidden = $2, reaction = $3, reply = $4
       WHERE id = $5 AND recipient_id = $6`,
      [favourite, hidden, reaction, reply, wish.id, req.user.id],
    );

    wish.favourite = favourite;
    wish.hidden = hidden;
    wish.reaction = reaction;
    wish.reply = reply;
    const mediaRows = await fetchWishMedia(wish.id);
    return res.json(formatWishEnvelope(wish, mediaRows));
  } catch {
    return res.status(500).json({ error: "Failed to update wish" });
  }
});

router.delete("/wishes/:id", requireUser, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(404).json({ error: "Wish not found" });
  }
  try {
    const { rows: mediaRows } = await pool.query(
      `SELECT m.file_path
       FROM wish_media m
       JOIN wishes w ON w.id = m.wish_id
       WHERE w.id = $1 AND w.recipient_id = $2`,
      [idParsed.data, req.user.id],
    );
    const result = await pool.query(
      "DELETE FROM wishes WHERE id = $1 AND recipient_id = $2",
      [idParsed.data, req.user.id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Wish not found" });
    }
    await deleteMediaFiles(mediaRows.map((m) => m.file_path));
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Failed to delete wish" });
  }
});

router.post("/wishes/:id/report", requireUser, async (req, res) => {
  const idParsed = uuidSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(404).json({ error: "Wish not found" });
  }
  const bodyParsed = reportSchema.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(422).json({ error: "Invalid report" });
  }

  try {
    const wish = await fetchOwnedWish(idParsed.data, req.user.id);
    if (!wish) {
      return res.status(404).json({ error: "Wish not found" });
    }
    if (!wish.unlocked) {
      return res.status(423).json({ error: "Wishes are still sealed" });
    }
    await pool.query(
      `INSERT INTO reports (wish_id, reason, attached_plaintext, status)
       VALUES ($1, $2, $3, 'open')`,
      [wish.id, bodyParsed.data.reason, bodyParsed.data.attachedPlaintext ?? null],
    );
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Failed to submit report" });
  }
});

export default router;
