import test from "node:test";
import assert from "node:assert/strict";
import session from "express-session";
import argon2 from "argon2";
import { authenticator } from "otplib";
import pool from "../db.js";
import { createApp } from "../index.js";
import { generateKeyPair, exportPublicKey } from "../../src/crypto/keys.js";
import { encryptWish } from "../../src/crypto/seal.js";

function createCookieClient(baseUrl) {
  let cookie = "";
  return async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (cookie) headers.set("cookie", cookie);
    const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      cookie = setCookie.split(";")[0];
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, json, text, headers: res.headers };
  };
}

function createFakeDb() {
  let nextUserId = 1;
  let nextReportId = 1;
  let nextAuditId = 1;
  const users = new Map();
  const wishes = new Map();
  const wishMedia = new Map();
  const reports = new Map();
  const admins = new Map();
  const auditLogs = [];

  const originalQuery = pool.query.bind(pool);

  pool.query = async (sql, params = []) => {
    const normalized = sql.replace(/\s+/g, " ").trim().toLowerCase();

    if (normalized.startsWith("insert into users")) {
      const [
        name,
        username,
        email,
        password_hash,
        public_key,
        wrapped_private_key,
        key_salt,
        key_iv,
        recovery_wrapped_key,
        reveal_at,
        blocked_senders,
      ] = params;
      const id = nextUserId++;
      users.set(id, {
        id,
        name,
        username,
        email,
        password_hash,
        public_key,
        wrapped_private_key,
        key_salt,
        key_iv,
        recovery_wrapped_key,
        reveal_at: new Date(reveal_at),
        is_private: false,
        blocked_senders: JSON.parse(blocked_senders),
        suspended: false,
        created_at: new Date(),
      });
      return { rows: [{ id }], rowCount: 1 };
    }

    if (normalized.includes("from users where id = $1") && normalized.includes("reveal_at <=")) {
      const u = users.get(params[0]);
      if (!u) return { rows: [], rowCount: 0 };
      return {
        rows: [{ reveal_at: u.reveal_at, unlocked: u.reveal_at.getTime() <= Date.now() }],
        rowCount: 1,
      };
    }

    if (normalized.includes("from users where id = $1")) {
      const u = users.get(params[0]);
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }

    if (normalized.includes("from users where email = $1")) {
      const u = [...users.values()].find((x) => x.email === params[0]);
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }

    if (normalized.includes("from users where username = $1")) {
      const u = [...users.values()].find((x) => x.username === params[0]);
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }

    if (normalized.startsWith("select count(*)::int as count from wishes where recipient_id = $1")) {
      const count = [...wishes.values()].filter(
        (w) => w.recipient_id === params[0] && w.hidden === false,
      ).length;
      return { rows: [{ count }], rowCount: 1 };
    }

    if (normalized.includes("from wishes where recipient_id = $1 and hidden = false")) {
      const rows = [...wishes.values()]
        .filter((w) => w.recipient_id === params[0] && w.hidden === false)
        .map((w) => ({ id: w.id, colour: w.lantern_colour, shape: w.lantern_shape }));
      return { rows, rowCount: rows.length };
    }

    if (normalized.includes("from wishes where recipient_id = $1 order by created_at desc")) {
      assert.equal(normalized.includes("ciphertext"), false, "Inbox SQL must never select ciphertext");
      const rows = [...wishes.values()]
        .filter((w) => w.recipient_id === params[0])
        .map((w) => ({
          id: w.id,
          colour: w.lantern_colour,
          shape: w.lantern_shape,
          floatType: w.float_type,
          seal: w.seal,
          hidden: w.hidden,
        }));
      return { rows, rowCount: rows.length };
    }

    if (normalized.startsWith("insert into wishes")) {
      const [
        id,
        recipient_id,
        sender_name,
        has_clue,
        clue,
        identified,
        float_type,
        seal,
        lantern_colour,
        lantern_shape,
        ciphertext,
        iv,
        ephemeral_public_key,
      ] = params;
      wishes.set(id, {
        id,
        recipient_id,
        sender_name,
        has_clue,
        clue,
        identified,
        guess_attempts: 0,
        float_type,
        seal,
        lantern_colour,
        lantern_shape,
        ciphertext,
        iv,
        ephemeral_public_key,
        opened: false,
        favourite: false,
        hidden: false,
        reaction: null,
        reply: null,
        created_at: new Date(),
      });
      return { rows: [], rowCount: 1 };
    }

    if (
      normalized.includes(
        "from wishes w join users u on u.id = w.recipient_id where w.id = $1 and w.recipient_id = $2",
      )
    ) {
      const w = wishes.get(params[0]);
      if (!w || w.recipient_id !== params[1]) return { rows: [], rowCount: 0 };
      const u = users.get(w.recipient_id);
      return {
        rows: [{ ...w, unlocked: u.reveal_at.getTime() <= Date.now() }],
        rowCount: 1,
      };
    }

    if (normalized.includes("from wish_media where wish_id = $1")) {
      const rows = [...wishMedia.values()].filter((m) => m.wish_id === params[0]);
      return { rows, rowCount: rows.length };
    }

    if (normalized.startsWith("update wishes set opened = true")) {
      const w = wishes.get(params[0]);
      if (w) w.opened = true;
      return { rows: [], rowCount: w ? 1 : 0 };
    }

    if (normalized.startsWith("update wishes set identified = true, guess_attempts = $1")) {
      const w = wishes.get(params[1]);
      if (w) {
        w.identified = true;
        w.guess_attempts = params[0];
      }
      return { rows: [], rowCount: w ? 1 : 0 };
    }

    if (normalized.startsWith("update wishes set guess_attempts = $1")) {
      const w = wishes.get(params[1]);
      if (w) w.guess_attempts = params[0];
      return { rows: [], rowCount: w ? 1 : 0 };
    }

    if (normalized.includes("from admins where username = $1")) {
      const a = [...admins.values()].find((x) => x.username === params[0]);
      return { rows: a ? [a] : [], rowCount: a ? 1 : 0 };
    }

    if (normalized.startsWith("insert into audit_log")) {
      auditLogs.push({
        id: nextAuditId++,
        admin_id: params[0],
        action: params[1],
        target: params[2],
        ip: params[3],
      });
      return { rows: [], rowCount: 1 };
    }

    if (normalized.includes("from wishes w join users u on u.id = w.recipient_id left join reports r")) {
      assert.equal(normalized.includes("ciphertext"), false, "Admin wishes SQL must never select ciphertext");
      const rows = [...wishes.values()].map((w) => ({
        id: w.id,
        recipientUsername: users.get(w.recipient_id)?.username,
        senderName: w.sender_name,
        createdAt: w.created_at,
        floatType: w.float_type,
        opened: w.opened,
        reportCount: [...reports.values()].filter((r) => r.wish_id === w.id).length,
      }));
      return { rows, rowCount: rows.length };
    }

    if (normalized.includes("from reports r join wishes w")) {
      assert.equal(normalized.includes("ciphertext"), false, "Admin reports SQL must never select ciphertext");
      const rows = [...reports.values()];
      return { rows, rowCount: rows.length };
    }

    if (normalized.startsWith("insert into reports")) {
      const id = nextReportId++;
      reports.set(id, {
        id,
        wish_id: params[0],
        reason: params[1],
        attached_plaintext: params[2],
        status: "open",
      });
      return { rows: [{ id }], rowCount: 1 };
    }

    throw new Error(`Unhandled SQL in fake DB: ${normalized}`);
  };

  return {
    users,
    wishes,
    admins,
    auditLogs,
    restore() {
      pool.query = originalQuery;
    },
  };
}

test("Reveal gating, no plaintext in DB, guess limit, and admin access control", async () => {
  process.env.NODE_ENV = "test";
  process.env.DEFAULT_REVEAL_AT = "2027-01-01T00:00:00+05:30";
  const db = createFakeDb();
  const app = createApp({ sessionStore: new session.MemoryStore() });
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const userClient = createCookieClient(baseUrl);
    const adminClient = createCookieClient(baseUrl);

    // Seed an admin account
    const adminPassword = "super-secure-admin-pass";
    const totpSecret = authenticator.generateSecret();
    db.admins.set(1, {
      id: 1,
      username: "steward",
      password_hash: await argon2.hash(adminPassword, { type: argon2.argon2id }),
      totp_secret: totpSecret,
    });

    // Register a user with a real ECDH key pair
    const pair = await generateKeyPair();
    const publicKey = await exportPublicKey(pair.publicKey);
    const reg = await userClient("/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ananya",
        username: "ananya",
        email: "ananya@example.com",
        password: "strongpassword123",
        publicKey,
        wrappedPrivateKey: "d3JhcHBlZF9wcml2YXRlX2tleV9wbGFjZWhvbGRlcg==",
        keySalt: "c2FsdF9wbGFjZWhvbGRlcl8xMjM=",
        keyIv: "aXZfcGxhY2Vob2xkZXI=",
      }),
    });
    assert.equal(reg.status, 201);

    // Encrypt a wish client-side and upload it
    const secretText = "UNIQUE_PLAINTEXT_SENTINEL_2027";
    const sealed = await encryptWish(publicKey, { message: secretText, category: "New Year wish" });
    const form = new FormData();
    form.append("senderName", "Kavi");
    form.append("clue", "Your tea buddy");
    form.append("colour", "amber");
    form.append("shape", "round");
    form.append("floatType", "Lantern");
    form.append("seal", "Gold");
    form.append("ciphertext", sealed.ciphertext);
    form.append("iv", sealed.iv);
    form.append("ephemeralPublicKey", sealed.ephemeralPublicKey);

    const sendRes = await fetch(`${baseUrl}/profiles/ananya/wishes`, {
      method: "POST",
      body: form,
    });
    assert.equal(sendRes.status, 201);
    const { id: wishId } = await sendRes.json();

    // Database check: stored row contains NO plaintext message text
    const storedWish = db.wishes.get(wishId);
    assert.ok(Buffer.isBuffer(storedWish.ciphertext));
    assert.equal(storedWish.ciphertext.toString("utf8").includes(secretText), false);

    // BEFORE reveal: inbox returns only sealed metadata, no ciphertext
    const inboxBefore = await userClient("/inbox");
    assert.equal(inboxBefore.status, 200);
    assert.equal(inboxBefore.json.unlocked, false);
    assert.equal("ciphertext" in inboxBefore.json.lanterns[0], false);
    assert.equal(inboxBefore.text.includes(secretText), false);

    // BEFORE reveal: open returns 423 Locked and no ciphertext
    const openBefore = await userClient(`/wishes/${wishId}/open`, { method: "POST" });
    assert.equal(openBefore.status, 423);
    assert.equal(openBefore.text.includes("ciphertext"), false);

    // Non-admin gets 403 on admin endpoints
    const nonAdminRes = await userClient("/admin/wishes");
    assert.equal(nonAdminRes.status, 403);

    // Simulate reveal time passing on the server (DB clock)
    db.users.get(1).reveal_at = new Date("2020-01-01T00:00:00Z");

    // AFTER reveal: open returns ciphertext, omits sender name because clue is unresolved
    const openAfter = await userClient(`/wishes/${wishId}/open`, { method: "POST" });
    assert.equal(openAfter.status, 200);
    assert.equal(openAfter.json.ciphertext, sealed.ciphertext);
    assert.equal(openAfter.json.name, undefined);

    // Guess limit enforcement (3 wrong attempts allowed, 4th returns 429)
    for (let i = 1; i <= 3; i++) {
      const guessRes = await userClient(`/wishes/${wishId}/identify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess: `WrongName${i}` }),
      });
      assert.equal(guessRes.status, 200);
      assert.equal(guessRes.json.name, null);
      assert.equal(guessRes.json.attempts, i);
    }
    const fourthGuess = await userClient(`/wishes/${wishId}/identify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guess: "Kavi" }),
    });
    assert.equal(fourthGuess.status, 429);

    // Admin logs in with password + TOTP and inspects wishes (never ciphertext)
    const token = authenticator.generate(totpSecret);
    const adminLogin = await adminClient("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "steward", password: adminPassword, totp: token }),
    });
    assert.equal(adminLogin.status, 200);

    const adminWishes = await adminClient("/admin/wishes");
    assert.equal(adminWishes.status, 200);
    assert.equal(adminWishes.json.length, 1);
    assert.equal(adminWishes.json[0].senderName, "Kavi");
    assert.equal("ciphertext" in adminWishes.json[0], false);
    assert.equal("iv" in adminWishes.json[0], false);
    assert.equal(adminWishes.text.includes(sealed.ciphertext), false);
    assert.equal(adminWishes.text.includes(secretText), false);
  } finally {
    server.close();
    db.restore();
  }
});
