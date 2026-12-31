import { useEffect, useRef, useState, type FormEvent } from "react";
import Float from "./Float";
import Sound from "./Sound";
import type { RiverLight } from "../api";
import { X, Heart, Reply, EyeOff, Flag, Trash2, Eye, Smile, Sun, Flower2 } from "lucide-react";
import { api, type OpenWish, type Update } from "../api";
import { Lotus } from "./Lake";
import Greeting from "./Book";
import StoryCard from "./StoryCard";
import css from "./WishDialog.module.css";

function chime() {
  try {
    const audio = new AudioContext();
    for (const [i, hz] of [523.25, 783.99, 1046.5].entries()) {
      const note = audio.createOscillator(),
        gain = audio.createGain(),
        start = audio.currentTime + i * 0.105;
      note.frequency.value = hz;
      note.connect(gain).connect(audio.destination);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);
      note.start(start);
      note.stop(start + 1.5);
    }
    window.setTimeout(() => void audio.close(), 2000);
  } catch {
    /* Sound is optional. */
  }
}
interface Props {
  next?: () => void;
  sample?: OpenWish;
  light?: RiverLight;
  onCard?: (card: OpenWish) => void;
  id: string;
  read: boolean;
  quiet: boolean;
  muted: boolean;
  close: () => void;
  onRead: () => void;
}
export default function WishDialog({
  next,
  light,
  onCard,
  sample,
  id,
  read,
  quiet,
  muted,
  close,
  onRead,
}: Props) {
  const object = light?.float;
  const modal = useRef<HTMLDialogElement>(null);
  const seal = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const started = useRef(false);
  const [holding, hold] = useState(false);
  const [breaking, crack] = useState(false);
  const [wish, setWish] = useState<OpenWish>();
  const [error, fail] = useState("");
  function cancel() {
    clearTimeout(timer.current);
    timer.current = undefined;
    hold(false);
  }
  async function open() {
    if (started.current) return;
    started.current = true;
    cancel();
    fail("");
    crack(true);
    if (!read && !muted) chime();
    try {
      const [content] = await Promise.all([
        sample ?? api.open(id),
        new Promise((resolve) =>
          setTimeout(
            resolve,
            read || quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? 0
              : 610,
          ),
        ),
      ]);
      setWish(content);
      onCard?.(content);
      onRead();
    } catch {
      started.current = false;
      crack(false);
      fail("Couldn’t open this wish. Please try again.");
    }
  }
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    seal.current?.focus();
    if (read) void open();
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      clearTimeout(timer.current);
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={modal}
      className={`${css.modal} ${quiet ? css.quiet : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label="Open a lantern"
    >
      <button className={css.close} aria-label="Close wish" onClick={close}>
        <X size={21} />
      </button>
      {wish ? (
        sample ? (
          <div className={css.sample}>
            <Greeting art={sample.card!} name={sample.name} message={sample.message} />
            <button onClick={next ?? close}>Continue downriver</button>
          </div>
        ) : (
          <Letter
            wish={wish}
            setWish={(next) => {
              onCard?.(next);
              setWish(next);
            }}
            close={close}
          />
        )
      ) : (
        <div className={`${css.wrap} ${breaking ? css.breaking : ""}`}>
          {object && object !== "Lantern" && object !== "Drawing" && (
            <div className={css.object} data-kind={object}>
              <Float kind={object} />
            </div>
          )}
          <div className={css.envelope} data-seal={light?.seal}>
            <div className={css.flap} />
            <button
              ref={seal}
              className={`${css.seal} ${holding ? css.holding : ""}`}
              aria-label="Break wax seal"
              aria-describedby="hold-tip"
              disabled={breaking}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0 || timer.current !== undefined) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                hold(true);
                timer.current = window.setTimeout(open, 1000);
              }}
              onPointerUp={cancel}
              onPointerCancel={cancel}
              onLostPointerCapture={cancel}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                if (e.detail === 0) void open();
              }}
            >
              <svg className={css.ring} viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="57" pathLength="1" />
              </svg>
              {[0, 1].map((i) => (
                <span key={i}>
                  <Lotus />
                </span>
              ))}
            </button>
          </div>
          <p id="hold-tip" role="status">
            {breaking ? "Opening your wish…" : "Hold the seal for 1 second or press Enter"}
          </p>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </dialog>
  );
}

function Letter({
  wish: w,
  setWish,
  close,
}: {
  wish: OpenWish;
  setWish: (w: OpenWish) => void;
  close: () => void;
}) {
  const [mode, change] = useState("");
  const [shareCopy, setShareCopy] = useState(false);
  const [busy, wait] = useState(false);
  const [status, say] = useState("");
  const [attempts, attempt] = useState(w.attempts ?? 0);
  const [answer, respond] = useState("");
  const [check, score] = useState("");
  const [guess, type] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  async function run(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await task();
    } catch {
      say("Something went wrong. Please try again.");
    } finally {
      wait(false);
    }
  }
  function identify(value?: string) {
    void run(async () => {
      const { name } = await api.identify(w.id, value);
      if (name) {
        setWish(await api.open(w.id));
        say(value ? "You guessed it!" : "");
      } else {
        attempt(attempts + 1);
        say(
          attempts === 2
            ? "No more guesses. Show their name to find out."
            : `Not quite. ${2 - attempts} left.`,
        );
      }
    });
  }
  function update(patch: Update) {
    void run(async () => {
      const next = await api.update(w.id, patch);
      setWish(next);
      if (patch.hidden !== undefined) close();
      if (patch.reply) {
        change("");
        say("Reply sent.");
      }
      if (patch.favourite !== undefined)
        say(next.favourite ? "Saved to your memory jar." : "Removed from your memory jar.");
    });
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") ?? "").trim();
    if (mode === "Delete") {
      void run(async () => {
        await api.remove(w.id);
        close();
      });
      return;
    }
    if (!text) {
      say("Please enter some text.");
      return;
    }
    if (mode === "Report")
      void run(async () => {
        const attached = shareCopy
          ? `Message: ${w.message}${w.name ? `\nSender: ${w.name}` : ""}`
          : null;
        await api.report(w.id, text, attached);
        setShareCopy(false);
        change("");
        say("Report submitted.");
      });
    else update({ reply: text });
  }
  return (
    <article className={css.paper}>
      <div className={css.crest}>
        <Lotus />
      </div>
      <h2 tabIndex={-1} ref={heading}>
        {w.category}
      </h2>
      {w.card && (
        <div style={{ maxWidth: 300, margin: "16px auto" }}>
          <Greeting art={w.card} message={w.message} name={w.name} />
        </div>
      )}
      {!w.card && <p className={css.message}>{w.message}</p>}
      {w.card?.award && <p className={css.award}>Friendship award · {w.card.award}</p>}
      {w.card?.soundtrack && w.card.soundtrack !== "Silent" && (
        <div className={css.actions}>
          <Sound track={w.card.soundtrack} />
        </div>
      )}
      {w.card?.riddle && w.card.answer && (
        <form
          className={css.guess}
          onSubmit={(e) => {
            e.preventDefault();
            score(
              answer.trim().toLowerCase() === w.card?.answer?.trim().toLowerCase()
                ? "You remembered!"
                : "Try again",
            );
          }}
        >
          <strong>{w.card.riddle}</strong>
          <div>
            <input
              aria-label="Memory answer"
              value={answer}
              onChange={(e) => respond(e.target.value)}
            />
            <button>Check</button>
          </div>
          <button type="button" onClick={() => score(w.card!.answer!)}>
            Reveal answer
          </button>
          <p role="status">{check}</p>
        </form>
      )}
      {w.photoUrl && (
        <img
          className={css.photo}
          src={w.photoUrl}
          alt="Photo attached to this wish"
          onError={() => say("Photo unavailable.")}
        />
      )}
      {w.voiceUrl && (
        <audio
          className={css.voice}
          controls
          preload="metadata"
          aria-label="Voice wish"
          src={w.voiceUrl}
          onError={() => say("Voice recording unavailable.")}
        />
      )}
      <fieldset disabled={busy}>
        {w.name ? (
          <p className={css.from}>— {w.name}</p>
        ) : (
          <form
            className={css.guess}
            onSubmit={(e) => {
              e.preventDefault();
              if (attempts < 3 && guess.trim()) identify(guess.trim());
            }}
          >
            <p>
              <strong>Who sent it?</strong> {w.clue}
            </p>
            <div>
              <input
                required
                aria-label="Guess the sender"
                placeholder="Their name"
                value={guess}
                onChange={(e) => type(e.target.value)}
              />
              <button disabled={attempts >= 3 || !guess.trim()}>Guess</button>
            </div>
            <button type="button" onClick={() => identify()}>
              Show name
            </button>
          </form>
        )}
        <div className={css.actions}>
          <button
            aria-label="Favourite"
            title="Favourite"
            aria-pressed={w.favourite}
            onClick={() => update({ favourite: !w.favourite })}
          >
            <Heart fill={w.favourite ? "currentColor" : "none"} />
          </button>
          {(
            [
              ["Hug", Heart],
              ["Smile", Smile],
              ["Sunshine", Sun],
              ["Flower", Flower2],
            ] as const
          ).map(([label, Icon]) => (
            <button
              key={label}
              aria-label={`React: ${label}`}
              title={label}
              aria-pressed={w.reaction === label}
              onClick={() => update({ reaction: w.reaction === label ? "" : label })}
            >
              <Icon />
            </button>
          ))}
          <button
            onClick={() => {
              change("Reply");
              say("");
            }}
          >
            <Reply />
            Reply
          </button>
        </div>
        {w.reaction === "Hug" && <p className={css.hug}>A hug for you</p>}
        {w.reply && (
          <p className={css.reply}>
            <strong>Your reply:</strong> {w.reply}
          </p>
        )}
        <StoryCard wish={w} />
        <div className={css.secondary}>
          <button onClick={() => update({ hidden: !w.hidden })}>
            {w.hidden ? (
              <>
                <Eye />
                Restore
              </>
            ) : (
              <>
                <EyeOff />
                Hide
              </>
            )}
          </button>
          <button
            onClick={() => {
              change("Report");
              say("");
            }}
          >
            <Flag />
            Report
          </button>
          <button
            onClick={() => {
              change("Delete");
              say("");
            }}
          >
            <Trash2 />
            Delete
          </button>
        </div>
        {mode && (
          <form key={mode} onSubmit={submit} className={css.edit}>
            {mode === "Delete" ? (
              <p>Permanently delete this wish?</p>
            ) : (
              <textarea
                name="text"
                aria-label={mode}
                placeholder={
                  mode === "Reply" ? "Write a reply…" : "Why are you reporting this wish?"
                }
                defaultValue={mode === "Reply" ? w.reply : ""}
                required
              />
            )}
            {mode === "Report" && (
              <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "0.88rem" }}>
                <input
                  type="checkbox"
                  checked={shareCopy}
                  onChange={(e) => setShareCopy(e.target.checked)}
                />
                <span>
                  I confirm I want to attach a decrypted copy of this wish so admins can review it.
                </span>
              </label>
            )}
            <button
              type="button"
              onClick={() => {
                change("");
                say("");
              }}
            >
              Cancel
            </button>
            <button>{mode === "Reply" ? "Send reply" : mode}</button>
          </form>
        )}
        <p role="status">{busy ? "Saving…" : status}</p>
      </fieldset>
    </article>
  );
}
