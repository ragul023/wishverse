import { useRef, useState, type FormEvent } from "react";
import { Send, X, CheckCircle2, LockKeyhole } from "lucide-react";
import { artwork, api, registration, statusOf, type Profile } from "../api";
import { useShell } from "../app/Shell";
import { pagePath } from "../app/loaders";
import { Link, useSearchParams } from "react-router";
import CardEditor from "../components/CardEditor";
import { designs } from "../components/Greeting";
import css from "../components/CardEditor.module.css";
export default function CardStudio() {
  const [params] = useSearchParams();
  const [art, change] = useState(designs[Number(params.get("style"))] ?? designs[0]);
  const [message, set] = useState("May your year be filled with love, laughter & little miracles.");
  const { owner } = useShell();
  const [name, sign] = useState(owner?.name ?? "");
  const [missing, showMissing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [address, edit] = useState("");
  const [person, select] = useState<Profile>();
  const [busy, wait] = useState(false),
    [sent, confirm] = useState(false),
    [error, fail] = useState("");
  const draftKey = `card:${owner?.username ?? "guest"}`;
  const [notice, notify] = useState("");
  function draft(load: boolean) {
    try {
      if (load) {
        const data = JSON.parse(localStorage.getItem(draftKey) ?? "null");
        if (!data) {
          notify("No saved draft on this device.");
          return;
        }
        change(artwork.parse(data.art));
        set(data.message);
        sign(data.name);
        notify("Draft restored.");
      } else {
        localStorage.setItem(draftKey, JSON.stringify({ art, message, name }));
        notify("Saved on this device, including any photos.");
      }
    } catch {
      notify("Device storage unavailable.");
    }
  }
  const date = person ? Date.parse(person.revealAt) : NaN;
  const locked = date > Date.now();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || sent) return;
    const parsed = registration.shape.username.safeParse(address.trim().replace(/^@/, ""));
    if (!parsed.success) {
      fail("Enter a valid WishVerse username (without @).");
      return;
    }
    wait(true);
    fail("");
    try {
      if (!person) {
        const profile = await api.profile(parsed.data);
        if (!Number.isFinite(Date.parse(profile.revealAt))) {
          fail("Reveal date unavailable. Please try again later.");
          return;
        }
        select(profile);
        return;
      }
      await api.send(person.username, {
        name,
        message,
        card: art,
        shape: "sky",
        colour: art.theme === "Sunrise" ? "rose" : art.theme === "Fireworks" ? "violet" : "amber",
        category: "New Year wish",
      });
      confirm(true);
    } catch (err) {
      fail(
        statusOf(err) === 404
          ? "Wish page not found. Check the username."
          : "Couldn’t connect. Please try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className={css.studio}>
      <title>Card studio · WishVerse</title>
      <h1>
        New Year <em>card studio</em>
      </h1>
      <div className={css.words}>
        <label>
          Card greeting · {message.length} / 500
          <textarea
            rows={2}
            maxLength={500}
            value={message}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Your name
          <input
            placeholder="Sign your card"
            maxLength={60}
            value={name}
            onChange={(e) => sign(e.target.value)}
          />
        </label>
      </div>
      <div className={css.row} style={{ justifyContent: "center", gap: 20, color: "#ffd481" }}>
        <button onClick={() => draft(false)}>Save draft locally</button>
        <button onClick={() => draft(true)}>Restore draft</button>
        <button
          onClick={() => {
            localStorage.removeItem(draftKey);
            notify("Draft removed.");
          }}
        >
          Clear draft
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      <CardEditor
        onSend={() => {
          if (!name.trim() || !message.trim()) {
            showMissing(true);
            return;
          }
          showMissing(false);
          edit("");
          select(undefined);
          confirm(false);
          fail("");
          dialog.current?.showModal();
        }}
        standalone
        art={art}
        change={change}
        message={message}
        name={name}
      />
      {missing && (!name.trim() || !message.trim()) && (
        <p role="alert">Add a message and your name to send this card.</p>
      )}
      <dialog
        className={css.delivery}
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => fail("")}
        aria-labelledby="delivery-title"
      >
        <button
          type="button"
          aria-label="Close"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
        {sent && <CheckCircle2 size={40} />}
        <h2 id="delivery-title">{sent ? "Card sent!" : "Send a card"}</h2>
        {sent && (
          <p>
            Your card is on its way. Make your own card next, or create a page to collect cards from
            friends.
          </p>
        )}
        <form onSubmit={submit}>
          {!sent && (
            <label>
              Recipient’s WishVerse username
              <input
                required
                autoFocus
                autoCapitalize="none"
                spellCheck={false}
                readOnly={busy}
                placeholder="@username"
                value={address}
                onChange={(e) => {
                  edit(e.target.value);
                  select(undefined);
                  fail("");
                }}
              />
            </label>
          )}
          {person && (
            <>
              <strong>
                {person.name} · @{person.username}
              </strong>
              <p>
                <LockKeyhole size={16} />{" "}
                {locked
                  ? `Your card ${sent ? "is" : "will be"} sealed in their inbox until ${new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST.`
                  : "The reveal time has passed. They can open the card right away."}
              </p>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {sent && person ? (
            <div className={css.sentActions}>
              <Link to="/cards">Make my own card</Link>
              <Link to={pagePath(person.username)}>View their wish page</Link>
            </div>
          ) : (
            <button disabled={busy}>
              <Send size={17} />
              {busy
                ? "Please wait…"
                : person
                  ? locked
                    ? "Seal & send card"
                    : "Send now"
                  : "Find recipient"}
            </button>
          )}
        </form>
      </dialog>
    </section>
  );
}
