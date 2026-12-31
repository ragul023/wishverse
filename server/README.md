# WishVerse Server

Plain Node.js 20+ (ES Modules), Express, and PostgreSQL backend for WishVerse with end-to-end encrypted wishes.

## Setup

1. Create a PostgreSQL database:
   ```sql
   CREATE DATABASE wishverse;
   ```

2. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```
   Fill in `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `PORT`, `UPLOAD_DIR`, and optionally `ADMIN_IP_ALLOWLIST`. You can use `DATABASE_URL` instead of the `DB_*` values; when set, it takes precedence and must include the PostgreSQL password.

3. Install dependencies, run migrations, create an admin, and start the server:
   ```bash
   npm install
   npm run migrate
   npm run create-admin
   npm start
   ```

## Scripts

- `npm run migrate` — Applies SQL files in `migrations/` in order inside transactions and records them in `schema_migrations`.
- `npm run create-admin` — Creates an admin account in the `admins` table and prints a TOTP secret and `otpauth://` URI.
- `npm start` — Starts the Express API server.
- `npm test` — Runs the `node:test` suite (`test/*.test.js`).

## Production notes

- Run behind HTTPS (e.g., nginx or Caddy terminating TLS) and keep `NODE_ENV=production` so session cookies are `Secure`, `HttpOnly`, and `SameSite=Strict`.
- Keep `UPLOAD_DIR` outside any public web root.
- Set `ADMIN_IP_ALLOWLIST` to restrict `/api/admin/*` to trusted IPs.
