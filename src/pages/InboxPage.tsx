import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Heart,
  LockKeyhole,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, type Inbox, type OpenWish, type RiverLight as Light } from "../api";
import { useShell } from "../app/Shell";
import { pagePath } from "../app/loaders";
import Lake from "../components/Lake";
import Lantern from "../components/Lantern";
import { Journey } from "./River";
import WishDialog from "../components/WishDialog";
import shell from "../app/Shell.module.css";
import css from "./InboxPage.module.css";

import { Fireworks } from "./Bursts";
function Countdown({ date, onOpen }: { date: number; onOpen: () => void }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => {
      if (Date.now() >= date) onOpen();
      else tick(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, [date, onOpen]);
  const left = Math.ceil((date - now) / 1000);
  return (
    <p role="timer">
      {Number.isFinite(left)
        ? `Opening in ${Math.floor(left / 86400)}d ${Math.floor(left / 3600) % 24}h ${Math.floor(left / 60) % 60}m ${left % 60}s`
        : "Reveal time unavailable"}
    </p>
  );
}
export default function InboxPage() {
  const { owner, paused } = useShell();
  const [data, setData] = useState<Inbox>();
  const [failed, fail] = useState(false);
  const [refresh, reload] = useState(0);
  const [selected, select] = useState<Light>();
  const [hidden, toggle] = useState(false);
  const [offset, move] = useState(0);
  const [muted, mute] = useState(false);
  const [cards, collect] = useState<OpenWish[]>([]);
  const [opened, mark] = useState<string[]>([]);
  const [ready, unlock] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const value = await api.inbox();
        if (active) {
          setData(value);
          unlock(Date.now() >= Date.parse(value.revealAt));
          fail(false);
        }
      } catch {
        if (active) fail(true);
      }
    }
    void load();
    const t = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [refresh]);
  if (!owner) return null;
  const lights = (hidden ? data?.hidden : data?.lanterns) ?? [];
  const start = Math.min(offset, Math.max(0, Math.floor((lights.length - 1) / 5) * 5));
  const mine = pagePath(owner.username);
  const open = ready && !!data;
  if (open && lights.length)
    return (
      <>
        <Journey
          key={String(hidden)}
          lights={lights}
          cards={cards}
          onOpen={select}
          read={opened}
          tools={
            <>
              <nav className={css.riverNav}>
                <Link to="/jar">
                  <Heart size={17} />
                  Memory jar
                </Link>
                <button onClick={() => toggle(!hidden)}>
                  <EyeOff size={17} />
                  {hidden ? "Inbox" : "Hidden"}
                </button>
                <button
                  aria-label={muted ? "Enable chime" : "Mute chime"}
                  onClick={() => mute(!muted)}
                >
                  {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>
              </nav>
            </>
          }
        />
        {selected && open && (
          <WishDialog
            key={selected.id}
            id={selected.id}
            light={selected}
            onCard={(card) => collect((prev) => [...prev.filter((c) => c.id !== card.id), card])}
            read={opened.includes(selected.id)}
            quiet={paused}
            muted={muted}
            onRead={() =>
              mark((prev) => (prev.includes(selected.id) ? prev : [...prev, selected.id]))
            }
            close={() => {
              select(undefined);
              reload((n) => n + 1);
            }}
          />
        )}
      </>
    );
  return (
    <section className={css.inbox}>
      <title>Lantern inbox · WishVerse</title>
      <Lake lanterns={[]} />
      {open && (
        <>
          <Fireworks />
          <div className={css.reflection}>
            <Fireworks />
          </div>
        </>
      )}
      <div className={css.intro}>
        <div className={shell.year}>
          <span />
          {hidden ? "Hidden wishes" : "New Year 2027"}
          <span />
        </div>
        <h1>
          Your <em>lanterns</em>
        </h1>
        {failed ? (
          <button role="alert" className={shell.textLink} onClick={() => reload((n) => n + 1)}>
            Couldn’t refresh. Try again
          </button>
        ) : !data ? (
          <p role="status">Loading wishes…</p>
        ) : !lights.length ? (
          <>
            <p>{hidden ? "No hidden wishes." : "Your lake is waiting for its first wish."}</p>
            {!hidden && (
              <Link className={shell.cta} to={mine}>
                Invite friends
              </Link>
            )}
          </>
        ) : (
          <>
            <p>
              {lights.length} {lights.length === 1 ? "wish" : "wishes"}{" "}
              {open ? "· Choose a lantern to open" : "sealed"}
            </p>
            {!open && (
              <Countdown
                date={Date.parse(data.revealAt)}
                onOpen={() => {
                  unlock(true);
                  reload((n) => n + 1);
                }}
              />
            )}
          </>
        )}
        <nav>
          <Link to={mine}>My page</Link>
          <Link to="/jar">
            <Heart />
            Memory jar
          </Link>
          {open && (
            <>
              <button
                onClick={() => {
                  toggle(!hidden);
                  move(0);
                }}
              >
                <EyeOff />
                {hidden ? "Inbox" : "Hidden"}
              </button>
              <button
                aria-label={muted ? "Enable chime" : "Mute chime"}
                onClick={() => mute(!muted)}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
            </>
          )}
        </nav>
      </div>
      <div className={css.shore}>
        {lights.slice(start, start + 5).map((light, i) => (
          <button
            key={light.id}
            disabled={!open}
            aria-label={`${open ? "Open" : "Sealed"} lantern ${start + i + 1}, ${light.colour} ${light.shape}`}
            onClick={() => select(light)}
          >
            <div className={css.lamp}>
              <Lantern {...light} />
            </div>
            <div className={css.mirror}>
              <Lantern {...light} />
            </div>
            <span>
              {!open ? (
                <LockKeyhole size={15} />
              ) : opened.includes(light.id) ? (
                "Read"
              ) : (
                String(start + i + 1).padStart(2, "0")
              )}
            </span>
          </button>
        ))}
      </div>
      {lights.length > 5 && (
        <div className={css.pages}>
          <button disabled={!start} aria-label="Previous lanterns" onClick={() => move(start - 5)}>
            <ChevronLeft />
          </button>
          {start + 1}–{Math.min(start + 5, lights.length)} of {lights.length}
          <button
            disabled={start + 5 >= lights.length}
            aria-label="More lanterns"
            onClick={() => move(start + 5)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
