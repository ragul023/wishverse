import { useState, useRef, useEffect } from "react";
import {
  Link,
  Outlet,
  isRouteErrorResponse,
  useFetcher,
  useLoaderData,
  useLocation,
  useNavigation,
  useOutletContext,
  useRevalidator,
  useRouteError,
  useMatch,
  useNavigate,
  useRouteLoaderData,
} from "react-router";
import {
  CircleHelp,
  Pause,
  Play,
  X,
  Link2,
  Mail,
  Flame,
  LogOut,
  ArrowRight,
  Inbox,
  Heart,
} from "lucide-react";
import Music from "../components/Music";
import Lake, { Lotus } from "../components/Lake";
import useProfileUpdates from "./useProfileUpdates";
import type { Owner, Profile } from "../api";
import { pagePath, type logoutAction, type profileLoader } from "./loaders";
import css from "./Shell.module.css";

const steps = [
  { Icon: Link2, title: "Share your page", body: "Create a personal link and send it to friends." },
  {
    Icon: Mail,
    title: "Collect sealed wishes",
    body: "Friends design a card and sign their name. No account needed.",
  },
  {
    Icon: Flame,
    title: "Sail through your wishes",
    body: "On New Year’s Day, scroll downriver and break each seal to open a card.",
  },
];

function Guide({ owner }: { owner: Owner | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={css.help}
        aria-label="How it works"
        onClick={() => dialog.current?.showModal()}
      >
        <span>How it works</span>
        <CircleHelp size={21} />
      </button>
      <dialog ref={dialog} className={css.dialog} aria-labelledby="guide">
        <button className={css.icon} aria-label="Close" onClick={() => dialog.current?.close()}>
          <X size={18} />
        </button>
        <h2 id="guide">How it works</h2>
        {steps.map(({ Icon, title, body }) => (
          <div key={title} className="flex gap-4 my-6">
            <Icon className="shrink-0 text-amber-300" />
            <div>
              <strong>{title}</strong>
              <p>{body}</p>
            </div>
          </div>
        ))}
        <Link
          className={css.cta}
          onClick={() => dialog.current?.close()}
          to={owner ? pagePath(owner.username) : "/register"}
        >
          {owner ? "Go to my page" : "Create my page"}
          <ArrowRight size={18} />
        </Link>
      </dialog>
    </>
  );
}

interface ShellContext {
  owner: Owner | null;
  paused: boolean;
  launch: () => void;
  livePage?: Profile;
}
export function useShell() {
  return useOutletContext<ShellContext>();
}

export default function Shell() {
  const owner = useLoaderData<Owner | null>();
  const profile = useRouteLoaderData<typeof profileLoader>("profile");
  const updates = useProfileUpdates(owner?.username, profile);
  const inbox = useMatch("/inbox");
  const home = useMatch("/");
  const auth = useMatch("/register");
  const login = useMatch("/login");
  const navigation = useNavigation();
  const location = useLocation();
  const logout = useFetcher<typeof logoutAction>();
  const [paused, pause] = useState(false);
  const [released, setReleased] = useState<number[]>([]);
  const serial = useRef(0);
  function launch() {
    const id = ++serial.current;
    pause(false);
    setReleased((prev) => [...prev.slice(-9), id]);
    window.setTimeout(() => setReleased((prev) => prev.filter((n) => n !== id)), 5000);
  }
  const content = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const logoTaps = useRef<number[]>([]);
  const logoHold = useRef<number | undefined>(undefined);
  function handleLotusTap() {
    const now = Date.now();
    logoTaps.current = [...logoTaps.current.filter((t) => now - t < 3000), now];
    if (logoTaps.current.length >= 5) {
      logoTaps.current = [];
      navigate("/admin/login");
    }
  }
  useEffect(() => {
    content.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div className={`${css.page} ${paused ? css.paused : ""}`}>
      {!profile &&
        !inbox &&
        (home ? (
          <div style={{ position: "fixed", inset: 0, zIndex: -1 }}>
            <Lake landing released={released} />
          </div>
        ) : (
          <Lake released={[]} />
        ))}
      <header className={css.header}>
        <Link to="/" className={css.brand} aria-label="WishVerse home">
          <span
            onClick={(e) => {
              handleLotusTap();
              if (logoTaps.current.length === 0) e.preventDefault();
            }}
            onPointerDown={() => {
              window.clearTimeout(logoHold.current);
              logoHold.current = window.setTimeout(() => {
                logoTaps.current = [];
                navigate("/admin/login");
              }, 2000);
            }}
            onPointerUp={() => window.clearTimeout(logoHold.current)}
            onPointerCancel={() => window.clearTimeout(logoHold.current)}
            onPointerLeave={() => window.clearTimeout(logoHold.current)}
          >
            <Lotus />
          </span>
          WishVerse
        </Link>
        <nav className={css.nav} aria-label="Main">
          {home && <Guide owner={owner} />}
          {owner ? (
            <>
              {profile?.username === owner.username ? (
                <>
                  <Link to="/inbox" className={css.shortcut} aria-label="Inbox">
                    <Inbox size={18} />
                    <span>Inbox</span>
                  </Link>
                  <Link to="/jar" className={css.shortcut} aria-label="Memory jar">
                    <Heart size={18} />
                    <span>Memory jar</span>
                  </Link>
                </>
              ) : (
                !home && (
                  <Link className={css.myPage} to={pagePath(owner.username)}>
                    My page
                  </Link>
                )
              )}
              <logout.Form method="post" action="/logout">
                <button
                  disabled={logout.state !== "idle"}
                  className={css.outline}
                  aria-label="Log out"
                >
                  <LogOut size={16} />
                  <span>Log out</span>
                </button>
              </logout.Form>
              {logout.data && (
                <p role="alert" className={css.logoutError}>
                  {logout.data}
                </p>
              )}
            </>
          ) : (
            <Link className={css.outline} to={login || auth ? "/" : "/login"}>
              {login || auth ? "Home" : "Log in"}
            </Link>
          )}
          <Music />
          <button
            aria-label={paused ? "Resume animation" : "Pause animation"}
            className={css.icon}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
        </nav>
      </header>
      {updates.arrivals > 0 && (
        <div className={css.notice} role="status">
          <Inbox size={19} />
          <Link to="/inbox" onClick={updates.dismiss}>
            {updates.arrivals} new {updates.arrivals === 1 ? "wish" : "wishes"} in your inbox
          </Link>
          <button aria-label="Dismiss notification" onClick={updates.dismiss}>
            <X size={18} />
          </button>
        </div>
      )}
      {updates.failed && (
        <p className={css.offline} role="status">
          Can’t refresh wishes. Retrying in 30 seconds.
        </p>
      )}
      {navigation.state === "loading" && (
        <div role="status" className={css.loading}>
          <Lotus /> Loading…
        </div>
      )}
      <main
        ref={content}
        tabIndex={-1}
        className={
          home ? css.landing : profile || inbox ? css.profileContent : css.content
        }
      >
        <Outlet
          context={{ owner, paused, launch, livePage: updates.livePage } satisfies ShellContext}
        />
      </main>
    </div>
  );
}

export function Loading() {
  return (
    <main className={css.fallback} role="status">
      <Lotus />
      Loading WishVerse…
    </main>
  );
}
export function RouteError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  const retry = useRevalidator();
  return (
    <main className={`${css.page} ${css.fallback}`}>
      <Lake released={[]} />
      <section className={css.panel}>
        <div className={css.ornament}>
          <Lotus />
        </div>
        <h1>{missing ? "Page not found" : "Lost connection"}</h1>
        <p>
          {missing
            ? "Check the link. Wish pages start with @ followed by a username."
            : "We couldn’t load this page. Check your connection and try again."}
        </p>
        {!missing && (
          <button
            className={css.cta}
            disabled={retry.state !== "idle"}
            onClick={() => retry.revalidate()}
          >
            Try again
          </button>
        )}
        <Link to="/" className={css.textLink}>
          Back to WishVerse
        </Link>
      </section>
    </main>
  );
}
