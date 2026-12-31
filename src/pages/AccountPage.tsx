import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { ChevronRight, Heart, Inbox, LockKeyhole } from "lucide-react";
import { api, type OpenWish } from "../api";
import { Lotus } from "../components/Lake";
import WishDialog from "../components/WishDialog";
import { useShell } from "../app/Shell";
import shell from "../app/Shell.module.css";
import css from "./Jar.module.css";

const colours = { amber: "#ffbd55", rose: "#ff8296", jade: "#6ae4c4", violet: "#cda4ff" };
function Jar({ wishes }: { wishes: OpenWish[] }) {
  const light = 1 - 1 / (1 + wishes.length * 0.27);
  return (
    <div aria-hidden="true" className={css.jar} style={{ "--light": light } as CSSProperties}>
      <div className={css.lid} />
      <div className={css.glass}>
        {wishes.slice(-18).map((wish, i) => (
          <span
            key={wish.id}
            style={{
              left: `${7 + ((i * 31) % 69)}%`,
              bottom: `${6 + Math.floor(i / 3) * 11}%`,
              rotate: `${((i * 53) % 86) - 43}deg`,
              color: colours[wish.colour],
              animationDelay: `-${i * 0.7}s`,
            }}
          >
            <Heart fill="currentColor" size={14} />
          </span>
        ))}
        <div className={css.medal}>
          <Lotus />
        </div>
      </div>
    </div>
  );
}
export default function AccountPage() {
  const { paused } = useShell();
  const [wishes, set] = useState<OpenWish[]>([]);
  const [state, status] = useState<"loading" | "locked" | "ready" | "error">("loading");
  const [selected, select] = useState("");
  const [revision, reload] = useState(0);
  useEffect(() => {
    let active = true,
      timer: number | undefined;
    async function load() {
      try {
        const { revealAt } = await api.inbox();
        if (!active) return;
        const delay = Date.parse(revealAt) - Date.now();
        if (!Number.isFinite(delay)) throw Error();
        if (delay > 0) {
          status("locked");
          timer = window.setTimeout(load, Math.min(delay + 20, 2147483647));
          return;
        }
        const saved = await api.favourites();
        if (active) {
          set(saved);
          status("ready");
        }
      } catch {
        if (active) status("error");
      }
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [revision]);
  const ready = state === "ready";
  return (
    <section className={css.panel}>
      <title>Memory jar · WishVerse</title>
      <Jar wishes={ready ? wishes : []} />
      <div className={css.content}>
        <div className={shell.year}>
          <span />
          Keepsakes
          <span />
        </div>
        <h1>
          Memory <em>jar</em>
        </h1>
        <p role="status">
          {state === "loading" ? (
            "Gathering your favourites…"
          ) : state === "error" ? (
            "Couldn’t load your jar."
          ) : state === "locked" ? (
            <>
              <LockKeyhole size={16} /> Your jar opens with your wishes.
            </>
          ) : wishes.length ? (
            `${wishes.length} favourite ${wishes.length === 1 ? "wish" : "wishes"}`
          ) : (
            "Tap the heart on an opened wish to save it here."
          )}
        </p>
        {state === "error" && (
          <button className={shell.textLink} onClick={() => reload((n) => n + 1)}>
            Try again
          </button>
        )}
        {ready && wishes.length > 0 && (
          <div className={css.list}>
            {wishes.map((w) => (
              <button key={w.id} onClick={() => select(w.id)}>
                <Heart size={18} fill={colours[w.colour]} color={colours[w.colour]} />
                <span>
                  <strong>{w.name ?? "Mystery sender"}</strong>
                  <small>{w.message}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        )}
        <Link to="/inbox" className={shell.cta}>
          <Inbox size={18} />
          Back to inbox
        </Link>
      </div>
      {selected && (
        <WishDialog
          id={selected}
          read
          quiet={paused}
          muted
          onRead={() => {}}
          close={() => {
            select("");
            reload((n) => n + 1);
          }}
        />
      )}
    </section>
  );
}
