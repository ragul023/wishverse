import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Settings2, X, Maximize, BookHeart, Download, Share2 } from "lucide-react";
import { friends } from "../components/Float";
import Book from "../components/Book";
import Sound from "../components/Sound";
import type { OpenWish } from "../api";
import css from "./World.module.css";
export const themes = [
  "Lantern Lake",
  "Chennai Nights",
  "Temple Glow",
  "Moonlit Garden",
  "Cherry Blossom",
  "Cosmic River",
  "Winter Magic",
  "Neon Dreams",
];
export const hue = [0, 28, -24, 245, -49, 64, 185, 115];
const defaults = {
  animal: friends[0] as (typeof friends)[number],
  theme: 0,
  boat: "Rosewood",
  music: "River",
  avatar: "None" as (typeof friends)[number],
  title: "",
  welcome: "",
  private: false,
  lite: false,
  blocked: "",
};
export function useWorld(id: string) {
  const key = "world:" + id;
  const [world, set] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? "{}") } as typeof defaults;
    } catch {
      return defaults;
    }
  });
  function change(patch: Partial<typeof defaults>) {
    const next = { ...world, ...patch };
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Use session state instead. */
    }
  }
  return { world, change, id };
}
function Panel({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={() => ref.current?.showModal()}
      >
        {icon}
      </button>
      <dialog
        className={css.panel}
        ref={ref}
        onClose={() => {
          ref.current?.querySelectorAll<HTMLMediaElement>("audio").forEach((a) => a.pause());
        }}
      >
        <header>
          <h2>{label}</h2>
          <button aria-label="Close" onClick={() => ref.current?.close()}>
            <X size={19} />
          </button>
        </header>
        {children}
      </dialog>
    </>
  );
}
export default function Settings({
  world: w,
  change,
  id,
  profile = false,
  children,
}: { profile?: boolean; children?: ReactNode } & ReturnType<typeof useWorld>) {
  const [notice, say] = useState("");
  return (
    <Panel label="My world" icon={profile ? "Customise" : <Settings2 size={19} />}>
      <div className={css.grid}>
        <label>
          Lake theme
          <select value={w.theme} onChange={(e) => change({ theme: +e.target.value })}>
            {themes.map((t, i) => (
              <option value={i} key={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Profile avatar
          <select
            value={w.avatar}
            onChange={(e) => change({ avatar: e.target.value as typeof w.avatar })}
          >
            {friends.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Companion
          <select
            value={w.animal}
            onChange={(e) => change({ animal: e.target.value as typeof w.animal })}
          >
            {friends.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {(["boat", "music"] as const).map((key, i) => (
          <label key={key}>
            {i ? "Soundscape" : "Boat"}
            <select value={w[key]} onChange={(e) => change({ [key]: e.target.value })}>
              {(i ? ["River", "Flute", "Bells"] : ["Rosewood", "Jade", "Indigo"]).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <label>
        Lake name
        <input
          maxLength={25}
          value={w.title}
          placeholder="River of wishes"
          onChange={(e) => change({ title: e.target.value })}
        />
      </label>
      <label>
        Welcome message
        <input
          maxLength={80}
          value={w.welcome}
          onChange={(e) => change({ welcome: e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={w.lite}
          onChange={(e) => change({ lite: e.target.checked })}
        />{" "}
        Low motion & performance mode
      </label>
      {id !== "@preview" && (
        <>
          <label>
            <input
              type="checkbox"
              checked={w.private}
              onChange={(e) => change({ private: e.target.checked })}
            />{" "}
            Private lake · pause guest access
          </label>
          <label>
            Block sender names, comma separated
            <input value={w.blocked} onChange={(e) => change({ blocked: e.target.value })} />
          </label>
        </>
      )}
      {id !== "@preview" && <Capsule id={id} />}
      <small>
        Device only. Privacy and name filters simulate guest access in the demo, not secure account
        controls.
      </small>
      <div className={css.actions}>
        <Sound key={w.music} track={w.music} />
        {typeof document !== "undefined" && document.fullscreenEnabled && (
          <button
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                say("Fullscreen unavailable.");
              }
            }}
          >
            <Maximize size={16} /> Fullscreen
          </button>
        )}
        {children}
      </div>
      {notice}
    </Panel>
  );
}
export function Celebration({
  name,
  total,
  done,
  quiet,
}: {
  name: string;
  total: number;
  done: () => void;
  quiet: boolean;
}) {
  const [n, tick] = useState(quiet ? 0 : 5);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (!n) return;
    const t = setTimeout(() => tick(n - 1), 900);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <dialog className={css.intro} ref={ref} onCancel={done}>
      <small>WISHVERSE · 2027</small>
      <h2 key={n}>{n || `Happy New Year, ${name}!`}</h2>
      {!n && (
        <p>
          {total} {total === 1 ? "surprise" : "surprises"} waiting on the river
        </p>
      )}
      <button onClick={done}>{n ? "Skip intro" : "Begin my journey"}</button>
    </dialog>
  );
}
export const Recap = memo(function Recap({ cards, total }: { cards: OpenWish[]; total: number }) {
  const [status, say] = useState("");
  const all = cards.length >= total;
  const popular = cards
    .map((c) => c.category)
    .sort(
      (a, b) =>
        cards.filter((c) => c.category === b).length - cards.filter((c) => c.category === a).length,
    )[0];
  const summary = `My WishVerse · 2027\n${cards.length} wishes opened · ${new Set(cards.map((c) => c.name).filter(Boolean)).size} known friends\n${cards.filter((c) => c.card?.strokes.length).length} drawings · ${cards.filter((c) => c.voiceUrl).length} voice notes · ${cards.filter((c) => c.favourite).length} favourites${popular ? "\nTop category · " + popular : ""}`;
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: summary });
      else {
        await navigator.clipboard.writeText(summary);
        say("Copied to clipboard.");
      }
    } catch {
      say("Sharing cancelled or unavailable.");
    }
  }
  const pages = useRef<HTMLDivElement>(null);
  const [busy, wait] = useState(false);
  async function album() {
    wait(true);
    say("Preparing album…");
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const { toPng } = await import("html-to-image");
      await document.fonts.ready;
      const nodes = Array.from(pages.current!.children) as HTMLElement[];
      for (const [i, node] of nodes.entries()) {
        const link = document.createElement("a");
        link.download = `WishVerse-2027-${String(i + 1).padStart(2, "0")}.png`;
        link.href = await toPng(node, { pixelRatio: 3, preferredFontFormat: "woff2" });
        link.click();
        // Space downloads so browsers do not drop consecutive files.
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
      say("PNG images downloaded.");
    } catch {
      say("Could not prepare album. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <Panel label="My recap" icon={<BookHeart size={19} />}>
      <p className={css.stats}>{summary}</p>
      {all ? (
        <div className={css.bonus}>
          A secret wish for you
          <br />
          May the kindness you sent into the world find its way back to you.
        </div>
      ) : (
        <p>Open {total - cards.length} more for a secret wish.</p>
      )}
      <div className={css.actions}>
        <button onClick={share}>
          <Share2 size={16} /> Share stats
        </button>
        <button disabled={busy || !cards.length} onClick={album}>
          <Download size={16} /> Save PNGs
        </button>
      </div>
      <small>
        Sharing includes counts only. PNG downloads include each opened card cover and message page,
        not separate media attachments.
      </small>
      <p>{status}</p>
      <div
        aria-hidden="true"
        style={{ position: "fixed", left: 0, top: 0, width: 0, height: 0, overflow: "hidden" }}
      >
        <div ref={pages} style={{ width: 360 }}>
          {busy &&
            cards.map((c) => (
              <Book
                key={c.id}
                print
                art={c.card ?? { theme: "Midnight", avatar: null, strokes: [] }}
                name={c.name}
                message={c.message}
              />
            ))}
        </div>
      </div>
    </Panel>
  );
});

function Capsule({ id }: { id: string }) {
  const key = "capsule:" + id;
  const [saved, set] = useState<{ date: string; text: string } | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  });
  const [error, fail] = useState(false);
  const [now, tick] = useState(Date.now);
  return (
    <details style={{ marginTop: 16 }} onToggle={() => tick(Date.now())}>
      <summary>Time capsule · a note to myself</summary>
      {saved ? (
        <>
          <p>
            {now >= Date.parse(saved.date)
              ? saved.text
              : `Opens ${new Date(saved.date).toLocaleString()}`}
          </p>
          <button
            onClick={() => {
              localStorage.removeItem(key);
              set(null);
            }}
          >
            Delete capsule
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const entry = { date: String(data.get("date")), text: String(data.get("text")) };
            try {
              if (Date.parse(entry.date) <= Date.now()) throw Error();
              localStorage.setItem(key, JSON.stringify(entry));
              set(entry);
              fail(false);
            } catch {
              fail(true);
            }
          }}
        >
          <label>
            Note
            <input required name="text" maxLength={500} />
          </label>
          <label>
            Open on
            <input required name="date" type="datetime-local" />
          </label>
          <button style={{ marginTop: 8 }}>Seal on device</button>
          {error && "Check the future date and device storage."}
        </form>
      )}
    </details>
  );
}
