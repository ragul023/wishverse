import { useEffect, useState, useRef, type CSSProperties, type PointerEvent } from "react";
import { Companion } from "../components/Float";
import Settings, { useWorld, hue } from "./World";

import { Link, useLoaderData } from "react-router";
import { Inbox, LockKeyhole, Send, Share2, Eye, UserRound } from "lucide-react";
import { pagePath, type profileLoader } from "../app/loaders";
import { useShell } from "../app/Shell";
import type { Profile } from "../api";
import Lake from "../components/Lake";
import usePageSharing from "../components/SharePage";
import shell from "../app/Shell.module.css";
import css from "./ProfilePage.module.css";

const calendar = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export function timeLeft(revealAt: string, now: number) {
  const seconds = Math.max(0, Math.ceil((Date.parse(revealAt) - now) / 1000));
  const parts = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  return {
    parts,
    open: seconds === 0,
    night: Number.isFinite(seconds) ? 0.78 * (1 - Math.min(1, Math.sqrt(seconds / 86400))) : 0,
  };
}
function Clock({ parts }: { parts: number[] }) {
  return (
    <div className={css.timer} role="timer" aria-label="Time until wishes open">
      {["Days", "Hours", "Minutes", "Seconds"].map((label, i) => (
        <div key={label}>
          <b>{String(parts[i]).padStart(2, "0")}</b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function ProfileLake({ page, mine }: { page: Profile; mine: boolean }) {
  const { owner } = useShell();
  const [now, setNow] = useState(Date.now);
  const [preview, setPreview] = useState(false);
  const water = useRef<HTMLDivElement>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number }>();
  const { open, parts, night } = timeLeft(page.revealAt, now);
  const valid = Number.isFinite(parts[0]);
  useEffect(() => {
    if (open || !valid) return;
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [open, valid]);
  function touchWater(event: PointerEvent<HTMLElement>) {
    if (
      (event.target as Element).closest("a,button,dialog") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const box = water.current?.getBoundingClientRect();
    if (!box) return;
    const y = event.clientY - box.top;
    if (y > box.height * 0.71) setRipple({ x: event.clientX - box.left, y, id: event.timeStamp });
  }
  const settings = useWorld(page.username),
    w = settings.world;
  const host = mine && !preview;
  const { username, name, count } = page;
  const { share, tools } = usePageSharing(username, name, host);
  const handle = pagePath(username);
  const wishes = `${count} ${count === 1 ? "wish" : "wishes"} ${open ? "received" : "sealed"}`;
  return (
    <section
      className={css.profile}
      style={{ "--night": night } as CSSProperties}
      onPointerDown={touchWater}
      aria-labelledby="page-title"
    >
      <title>{`${name}’s wish lake · WishVerse`}</title>
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: -1,
          filter: `hue-rotate(${hue[w.theme]}deg)`,
        }}
      >
        <Lake lanterns={page.lanterns} />
      </div>
      <div ref={water} className={css.water} aria-hidden="true">
        {ripple && (
          <i className={css.ripple} key={ripple.id} style={{ left: ripple.x, top: ripple.y }} />
        )}
      </div>
      <div className={css.hero}>
        {w.avatar !== "None" && (
          <div style={{ width: 78, margin: "0 auto 10px" }}>
            <Companion animal={w.avatar} />
          </div>
        )}
        <div className={`${shell.year} ${css.eyebrow}`}>
          <span />
          {open ? <Inbox size={15} /> : <LockKeyhole size={15} />}
          {wishes}
          <span />
        </div>
        <h1 id="page-title" className={name.length > 15 ? css.longName : ""}>
          {w.title || (
            <>
              <bdi>{name}</bdi>’s <em>wish lake</em>
            </>
          )}
        </h1>
        <p className={css.handle}>{w.welcome || `@${username}`}</p>
        {open ? (
          <p className={css.revealed} role="status">
            Happy New Year!
          </p>
        ) : valid ? (
          <>
            <Clock parts={parts} />
            <p className={css.date}>
              Wishes open{" "}
              <time dateTime={page.revealAt}>{calendar.format(Date.parse(page.revealAt))} IST</time>
            </p>
          </>
        ) : (
          <p role="alert" className={css.date}>
            The reveal time is unavailable.
          </p>
        )}
        {host && open ? (
          <Link className={shell.cta} to="/inbox">
            <Inbox size={20} />
            Open my inbox
          </Link>
        ) : !host ? (
          <div className={shell.heroActions}>
            <Link to={`${handle}/write`} className={shell.cta}>
              <Send size={19} />
              Send a card
            </Link>
            <Link to={owner ? pagePath(owner.username) : "/register"} className={shell.preview}>
              {owner ? "My page" : "Make my own page"}
            </Link>
          </div>
        ) : host && !open ? (
          <button className={shell.cta} onClick={share}>
            <Share2 size={19} />
            Invite friends
          </button>
        ) : null}
      </div>
      <div className={css.footer}>
        {host && !open && (
          <p>
            {count
              ? "Invite more friends to light up your lake."
              : "Share your page to receive your first lantern."}
          </p>
        )}
        {host && <Settings profile {...settings} />}
        {tools}
        {mine && (
          <button className={css.view} onClick={() => setPreview((v) => !v)}>
            {preview ? (
              <>
                <UserRound size={15} />
                Back to my page
              </>
            ) : (
              <>
                <Eye size={16} />
                View as a friend
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
export default function ProfilePage() {
  const initial = useLoaderData<typeof profileLoader>();
  const { owner, livePage } = useShell();
  return (
    <ProfileLake
      key={initial.username}
      page={livePage ?? initial}
      mine={owner?.username === initial.username}
    />
  );
}
