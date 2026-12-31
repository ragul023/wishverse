# WishVerse frontend — Stage 6

Export the full project (including `.figma/make/site.json`) into `Q:\newyear`. In PowerShell with Node 22.13+ and pnpm 10:

```powershell
Set-Location Q:\newyear
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
```

`pnpm exec tsc --noEmit` checks strict typing. `pnpm build` produces `dist/`.

Use `api` from `src/api/index.ts` only. Types and Zod schemas: `src/api/types.ts`. Development defaults to mock mode; set `VITE_USE_MOCK=false` to use the API while developing. Production builds always use the Express API at `/api`. The development mock keeps temporary data in one tab until reload and has no backend, cross-device sharing or permanent storage. Use test credentials only in mock mode. The landing animation does not send data.

## Trying the account flow

1. Choose **Create my page**. Enter a name, username (without `@`), test email and a test password of at least eight characters. Usernames are lowercased and allow 3–24 letters, digits or underscores.
2. After registration the browser opens `/@username`. Follow **Inbox** and **Memory jar** to check owner navigation. The jar lists non-hidden favourites only after reveal.
3. Choose **Log out**, then use **Log in** with the same details in that tab. A signed-out visit to `/inbox` or `/jar` takes you to `/login` and returns you to the requested page on success.

The public profile and `/@username/write` do not require login. When hosting the SPA, serve `index.html` on direct navigation to frontend routes, excluding the API and static assets.

## Trying the lake and sharing

- In mock mode, visit `/@nila_2027`. This reserved sample has 14 decorative lanterns and no accessible account. New registrations start with zero wishes.
- On your own page, select **View as a friend** to see the guest action. **Invite friends** uses the native share sheet if available. The QR dialog also supports WhatsApp and a selectable link when clipboard access is denied.
- QR codes and links target the current origin and `/@username`. The mock can answer public profile lookups from another tab of the same browser using `BroadcastChannel` while the original tab stays open. It does not share credentials or sessions. This preview needs the same origin and storage partition. Use the real API and a public app URL for cross-device sharing.
- While signed in, the app polls `GET /profiles/:username` for your public count every 30 seconds. A count increase triggers an in-app notification. Signed-out visitors refresh the public profile on the same interval. Neither flow requests names of senders, messages, clues or media. The sky darkens over the final 24 hours. The displayed reveal date uses India Standard Time.

## Sending a wish

1. Visit `/@nila_2027/write` to try the sample locally. To test delivery to a registered page, keep its original tab open and paste the copied profile link into another tab in the same browser.
2. Choose **Send a card**, enter a nonblank name and message (up to 500 characters), select a category, shape and colour, and optionally add a clue. A clue hides the sender’s name when the wish opens.
3. **Seal & send** calls `api.send`. The form keeps its draft on error. On confirmation the sender sees the lantern leave, followed by a link back to the profile and an invitation to create a page. Signed-in users can return to their existing page.

For mock delivery, the public lookup returns a tab-specific `BroadcastChannel` address. The guest sends the new wish there; the recipient tab validates it, keeps it in memory, and acknowledges it with sealed metadata only. This simulates delivery, not secure storage or authentication. Use fictional content and distinct test handles. Refreshing the recipient tab discards its mock data. The sample profile is local to each tab. With `VITE_USE_MOCK=false` during development, submission uses the multipart endpoint below; production builds always use this real API.

Set `VITE_REVEAL_AT` in `.env.local` to a timestamp including the offset. Default: `2027-01-01T00:00:00+05:30` (midnight India time). Use `2020-01-01T00:00:00Z` to test an unlocked inbox or a future timestamp to test sealing. Restart Vite after changes. For Axios (`src/api/http.ts`), development can set `VITE_USE_MOCK=false` and `VITE_API_URL=/api` or an absolute base URL. Production always uses the real API at `/api`. The server determines the real reveal time.

## River journey

Open `/preview` or choose **Preview the river journey** from Home. Ten fictional sample wishes are independent of any account or reveal date. Scroll vertically or use the arrows, tap the nearest light, then hold the seal for a second or press Enter. The actual owner journey replaces the inbox grid after reveal.

Before reveal, `/inbox` and `/profiles/:username` must return only sealed light metadata. **Only after reveal**, the owner-only `/inbox` may additionally include `drawing` on each light, containing only non-signature strokes for the Drawing option, plus optional `float` and `seal` metadata on the light. Do not include the full card, avatar, sender or text in this response. The river falls back to a lantern if no strokes are supplied. `/open` still returns one complete wish at a time.

## Testing the owner reveal

From **Log in**, choose **Try the reveal demo** (mock mode only). This opens an isolated fictional account, `meera_demo`, with a past reveal date and five sample wishes. Its first sender is Kavi. Ordinary accounts still use `VITE_REVEAL_AT`. Use only fictional data in this public demo.

The inbox refreshes sealed metadata every 30 seconds. The owner response can include a `hidden` array of lantern metadata, separate from the visible `lanterns` and `count`. Hidden wishes should be omitted from the public page and jar. The public page never returns a hidden list. Read indicators last for the current inbox visit. The app calls `/open` for a single chosen lantern only after the reveal time and seal interaction. `reaction` uses Smile, Sunshine, Flower or an empty string to clear. Mock replies and reports are stored in memory only, not delivered externally.

## Media, music and postcards

- The composer accepts one JPG/PNG up to 5 MiB and one voice clip up to 60 seconds. Voice files must be decodable by the browser. Recording requires a secure context, microphone permission and `MediaRecorder`; use **Audio file** if recording is unavailable. `photo`, `voice` and `seconds` are optional multipart fields. Return playable `photoUrl` / `voiceUrl` only on unlocked owner responses. Use secure same-origin URLs or time-limited media URLs.
- Press the music note in the header to start the instrumental loop, then press mute to stop it. The seal chime has a separate control in the inbox.
- The reveal demo includes two favourites. Open **Memory jar** to revisit them. Adding favourites brightens the jar. Choose **Download story card** on an opened wish for a 1080 × 1920 PNG generated on-device. The postcard includes the message and visible signature only, not attachments, hidden names, clues or replies.

## Assumed endpoints

JSON unless specified; username excludes @. Session via server-issued HttpOnly cookie. Owner operations require server-side ownership checks. Invalid input: 400/422; signed out: 401; forbidden: 403; missing: 404; duplicate: 409; sealed: 423. Never include sealed content in errors.

| Method | Path                       | Input → result                                                         |
| ------ | -------------------------- | ---------------------------------------------------------------------- |
| POST   | /register                  | name, username, email, password → Owner and session                    |
| POST   | /login                     | email, password → Owner and session                                    |
| POST   | /logout                    | clear session → 204                                                    |
| GET    | /session                   | Owner or null                                                          |
| GET    | /profiles/:username        | public Profile: name, username, revealAt, count, up to 30 lanterns     |
| POST   | /profiles/:username/wishes | public multipart WishInput (voice file and seconds separate) → Lantern |
| GET    | /inbox                     | owner metadata only: revealAt, count, lanterns; poll every 30s         |
| POST   | /wishes/:id/open           | owner after reveal → OpenWish, omit name if clue is unresolved         |
| POST   | /wishes/:id/identify       | optional guess → {name} or {name:null}; omit guess for Show name       |
| PATCH  | /wishes/:id                | reply, reaction, hidden or favourite → updated OpenWish                |
| GET    | /favourites                | nonhidden favourite OpenWish[]                                         |
| DELETE | /wishes/:id                | remove → 204                                                           |
| POST   | /wishes/:id/report         | reason → 204                                                           |

Lantern contains only opaque id, colour and shape. Load inbox metadata before requesting any content, even when visiting the jar directly. The client blocks the last six operations until the reveal time. The backend must independently enforce time, ownership, protected media access and sender redaction. Validate actual audio duration (≤60 seconds), JPG/PNG contents and file size (≤5 MiB) server-side. Do not trust client clocks or duration metadata.

## Greeting cards and drawings

`/cards` is a standalone, account-free 4:5 PNG editor. **Save to device** exports locally without uploading. **Send a card** looks up the recipient by username, shows their reveal time and submits the card to their sealed inbox on confirmation. No download is needed. This is timed access, not a scheduled email or push notification. In `/:handle/write`, a card with a prefilled greeting replaces the plain letter. Lantern shape and colour are still sent as the public placeholder.

`POST /profiles/:username/wishes` accepts an optional `card` multipart field encoded as JSON. Validate against `artwork` in `src/api/types.ts`: one of the 20 values in `themes` (`Midnight`, `Sunrise`, `Fireworks`, `Kolam`, `Deepam`, `Lotus`, `Aurora`, `Marina`, `Moonlight`, `Confetti`, `Jasmine`, `Skyline`, `Sakura`, `Peacock`, `Snowfall`, `Starlight`, `Kites`, `Hearts`, `Disco`, `Balloons`), `avatar` (`Panda`, `Bunny`, `Kitten`, `Bear` or null) and up to 300 strokes. Each stroke has a hex `colour`, numeric `width` (1–16), and `points` as space-separated `x,y` pairs in a 320 × 400 view box. Store coordinates, not markup. Return `card` as an object only on authorised revealed `OpenWish` responses, never in profile or inbox metadata. The signature follows the existing sender-guessing rules. The mock reveal demo has an example Bunny card in the memory jar.

## Frontend-only experience

The first sample in `/preview` demonstrates page turning. The greeting is still one `message` (500 characters maximum). Longer notes use an illustrated cover and background-only text pages. The optional artwork fields for mood, effects, brushes, seal, floating object, stickers, compressed collage photos, music, award and memory challenge are defined in `src/api/types.ts`. Mock delivery supports them; no backend changes are included. Guest profiles never list card contents. When guessing, signature strokes are also withheld until identification in the mock.

Studio drafts (including photos), world preferences, name filters and time capsules use this browser's local storage. They are not encrypted, synced or secure access controls. Clear them on shared devices. Recap statistics and PNG downloads cover cards opened in this visit; separate voice and photo attachments are excluded. Photos placed directly on a card are part of its design.

## Production Backend — Encrypted Wish Format (E2EE)

In a production build, `src/api/http.ts` talks to the Express + PostgreSQL backend in `server/` using end-to-end encryption (Web Crypto API).

### Client-side crypto modules

- `src/crypto/keys.js` — ECDH P-256 key generation, PBKDF2-SHA256 (600,000 iterations) + AES-256-GCM private-key wrapping/unwrapping, and memory-only key storage.
- `src/crypto/recovery.js` — One-time recovery key wrapping/unwrapping.
- `src/crypto/seal.js` — Ephemeral ECDH + HKDF-SHA256 (`info = "WishVerse-2027-E2EE"`) + AES-256-GCM encryption/decryption for card JSON and media attachments.

### Encrypted wish upload (`POST /api/profiles/:username/wishes`)

Multipart form fields:

| Field | Type | Notes |
| --- | --- | --- |
| `senderName` | string | Plaintext (1–80 chars), visible to admins; withheld from recipient while clue is unresolved |
| `clue` | string (optional) | Plaintext clue (max 240 chars) |
| `colour` | enum | `amber`, `rose`, `jade`, `violet` |
| `shape` | enum | `round`, `sky`, `diamond` |
| `floatType` | enum (optional) | `Lantern`, `Bottle`, `Paper boat`, `Lotus`, `Butterfly`, `Gift`, `Star`, `Balloon`, `Drawing` |
| `seal` | enum (optional) | `Ruby`, `Gold`, `Jade` |
| `ciphertext` | base64 string | AES-256-GCM encrypted `{ message, category, card }` (max 500 KB raw) |
| `iv` | base64 string | 12-byte GCM IV |
| `ephemeralPublicKey` | JSON string | Sender's ephemeral ECDH P-256 public JWK |
| `photo` / `photoIv` | file / base64 (optional) | Encrypted JPEG/PNG bytes (max 5 MB) and its 12-byte IV |
| `voice` / `voiceIv` / `seconds` | file / base64 / number (optional) | Encrypted audio bytes (max 5 MB), IV, and duration (≤60 s) |

### Additional production endpoints

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/account/password` | Re-wraps the existing private key under a new password (no wish re-encryption) |
| PATCH | `/api/account/settings` | Updates `isPrivate` and `blockedSenders` |
| GET | `/api/wishes/:id` | Owner after reveal → encrypted wish envelope (`ciphertext`, `iv`, `ephemeralPublicKey`, `media[]`) |
| GET | `/api/wishes/:id/media/:mediaId` | Owner after reveal → raw encrypted bytes (`application/octet-stream`) |
| GET | `/api/admin/csrf` | Returns CSRF token for admin mutations |
| POST | `/api/admin/login` | Argon2id password + TOTP login (5 attempts / 15 min / IP) |
| POST | `/api/admin/logout` | Destroys admin session (CSRF required) |
| GET | `/api/admin/me` | Current admin session and CSRF token |
| GET | `/api/admin/stats` | Aggregate counts only |
| GET | `/api/admin/users` | User metadata only |
| POST | `/api/admin/users/:id/suspend` | Suspend user (CSRF required) |
| POST | `/api/admin/users/:id/restore` | Restore user (CSRF required) |
| GET | `/api/admin/wishes` | Wish metadata only (never selects ciphertext) |
| DELETE | `/api/admin/wishes/:id` | Delete wish and encrypted media files (CSRF required) |
| GET | `/api/admin/reports` | Reports plus optional user-attached `attachedPlaintext` |
| POST | `/api/admin/reports/:id/resolve` | Mark report `resolved` or `dismissed` (CSRF required) |
| GET | `/api/admin/audit` | Recent admin audit log entries |
