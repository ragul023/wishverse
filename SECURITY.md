# WishVerse Security Model

WishVerse is designed so that wishes stay end-to-end encrypted between the sender's browser and the recipient's browser. The Express server, PostgreSQL database, backups, and administrators cannot decrypt wish content.

## End-to-End Encryption

- **User keys (`src/crypto/keys.js`)**: At signup, the browser generates an ECDH P-256 key pair. The public key is stored in plaintext. The private key is wrapped client-side with AES-256-GCM using a key derived from the user's password via PBKDF2-SHA256 (600,000 iterations, random 16-byte salt, random 12-byte IV).
- **Recovery key (`src/crypto/recovery.js`)**: A one-time recovery key can also wrap and unwrap the same private key. Without the password or recovery key, encrypted wishes cannot be recovered.
- **Wish encryption (`src/crypto/seal.js`)**: When sending, the sender fetches the recipient's public key, generates an ephemeral ECDH P-256 key pair, derives an AES-256-GCM key via HKDF-SHA256 (`info = "WishVerse-2027-E2EE"`), and encrypts the full card JSON (`message`, `category`, `card`) plus any photo or voice attachment separately with fresh random IVs.
- **Memory-only unlock**: On login, the private key is unwrapped in the browser and held in JavaScript memory only (never stored in `localStorage` or `sessionStorage`).
- **Reveal gating**: The server enforces `reveal_at` using PostgreSQL `NOW()`. Before reveal, inbox and profile endpoints return only sealed metadata (`id`, `colour`, `shape`, `float`, `seal`). Ciphertext is returned only to the owner after reveal.

## What Admins Can and Cannot See

| Admins **CAN** see | Admins **CANNOT** see |
| --- | --- |
| User name, username, signup date, wish count, reveal date, private/suspended status | Wish message text |
| Wish metadata: recipient username, sender name, date, float type, opened, reported | Greeting cards, themes, avatars, drawings, stickers |
| Reports and simple aggregate statistics | Photos and voice attachments (encrypted on disk) |
| Audit log of admin logins and actions | Riddles, answers, and replies |
| A decrypted report copy **only if** the recipient explicitly confirmed attaching it | Any decryption key or user password |

## Admin Hardening

- Admins live in a separate `admins` table and are provisioned only via `npm run create-admin` (no public signup).
- Login requires an Argon2id password plus a 6-digit TOTP code (`otplib`).
- Sessions use `HttpOnly`, `Secure` (in production), `SameSite=Strict` cookies with a 30-minute idle timeout.
- Every state-changing admin request requires a valid `X-CSRF-Token`.
- Admin login is rate-limited to 5 attempts per 15 minutes per IP with temporary per-username lockout.
- Every admin login and action is recorded in `audit_log`.
- Optional `ADMIN_IP_ALLOWLIST` restricts `/api/admin/*` to trusted IP addresses.
- Admin routes include `<meta name="robots" content="noindex, nofollow">`. The hidden lotus-logo gesture is only a convenience, not a security boundary.

## Server Protections

- Strict `helmet` Content Security Policy and HSTS in production.
- CORS restricted to `CLIENT_ORIGIN` with credentials enabled.
- Prepared SQL statements everywhere (no string-interpolated SQL).
- Zod validation on all inputs; 500 KB ciphertext limit; 5 MB encrypted media file limit; 64 KB JSON body limit.
- Server-side enforcement of `is_private`, `blocked_senders`, and the 3-attempt sender guess limit.
- Request bodies, ciphertext, keys, and passwords are never logged.
