import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import argon2 from "argon2";
import { authenticator } from "otplib";
import pool from "../db.js";

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const username = (process.env.ADMIN_USERNAME || (await rl.question("Admin username: "))).trim();
    if (!username || username.length < 3 || username.length > 64) {
      throw new Error("Username must be between 3 and 64 characters.");
    }

    const password = process.env.ADMIN_PASSWORD || (await rl.question("Admin password (min 12 chars): "));
    if (!password || password.length < 12) {
      throw new Error("Admin password must be at least 12 characters.");
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    const totpSecret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(username, "WishVerse Admin", totpSecret);

    await pool.query(
      `INSERT INTO admins (username, password_hash, totp_secret)
       VALUES ($1, $2, $3)`,
      [username, passwordHash, totpSecret],
    );

    console.log("\nAdmin account created successfully.");
    console.log("Username:", username);
    console.log("TOTP Secret (store in your authenticator app):", totpSecret);
    console.log("otpauth URI (paste into an offline QR generator):", otpauthUrl);
    console.log("\nKeep this secret safe. It will not be shown again.\n");
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to create admin:", err.message);
  process.exit(1);
});
