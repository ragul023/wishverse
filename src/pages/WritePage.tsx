import Float from "../components/Float";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLoaderData } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Circle,
  Diamond,
  Eye,
  Heart,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  MessageCircle,
  Minus,
  Plus,
  RectangleVertical,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import {
  api,
  categories,
  colours,
  shapes,
  statusOf,
  wishInput,
  type Lantern as LanternData,
  type Profile,
  type WishInput,
} from "../api";
import { pagePath, type profileLoader } from "../app/loaders";
import { useShell } from "../app/Shell";
import CardEditor from "../components/CardEditor";
import { Ink, designs } from "../components/Greeting";
import Attachments from "../components/Attachments";
import Lantern from "../components/Lantern";
import { Lotus } from "../components/Lake";
import shell from "../app/Shell.module.css";
import css from "./WritePage.module.css";

const categoryIcons = {
  memory: Camera,
  compliment: Heart,
  "first impression": MessageCircle,
  "New Year wish": Sparkles,
};
const shapeIcons = { round: Circle, sky: RectangleVertical, diamond: Diamond };
const shades = { amber: "#ffb238", rose: "#ff6888", jade: "#43cfb4", violet: "#bb8aff" };
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function sealedUntil(revealAt: string) {
  const date = Date.parse(revealAt);
  return date > Date.now()
    ? `Sealed until ${dateFormat.format(date)}`
    : "Only the recipient can read your wish";
}

interface Receipt {
  lantern: LanternData;
  card?: WishInput["card"];
  origin?: DOMRect;
}
function Sent({
  receipt,
  profile,
  onClose,
}: {
  receipt: Receipt;
  profile: Profile;
  onClose: () => void;
}) {
  const { owner, paused } = useShell();
  const reduced = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    dialog.current?.showModal();
    heading.current?.focus({ preventScroll: true });
  }, []);
  const { origin, lantern } = receipt;
  const drawing = receipt.card?.strokes.filter((s) => !s.signature) ?? [];
  const kind = receipt.card?.float ?? (drawing.length ? "Drawing" : "Lantern");
  const fly = origin && !paused && !reduced;
  return (
    <>
      {fly && (
        <motion.div
          aria-hidden="true"
          className={css.flight}
          style={{ "--glow": shades[lantern.colour] } as CSSProperties}
          initial={{
            x: origin.left + origin.width / 2,
            y: origin.top + origin.height / 2,
            width: origin.width,
            opacity: 1,
          }}
          animate={{
            x: [null, window.innerWidth * 0.5, window.innerWidth * 0.56],
            y: [null, window.innerHeight * 0.51, -130],
            width: [null, 144, 50],
            opacity: [1, 1, 0],
            rotate: [-6, 5, -7],
          }}
          transition={{ duration: 1.9, times: [0, 0.38, 1], ease: "easeInOut" }}
        >
          {kind !== "Drawing" && kind !== "Lantern" ? (
            <Float kind={kind} />
          ) : kind === "Drawing" && drawing.length ? (
            <svg viewBox="0 0 320 400">
              <Ink strokes={drawing} />
            </svg>
          ) : (
            <Lantern colour={lantern.colour} shape={lantern.shape} />
          )}
        </motion.div>
      )}
      <motion.dialog
        ref={dialog}
        className={`${css.sent} ${css.sentOverlay}`}
        onCancel={(event) => {
          event.preventDefault();
          dialog.current?.close();
        }}
        onClose={onClose}
        initial={fly ? { opacity: 0, y: 18 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: fly ? 1.2 : 0, duration: 0.46 }}
      >
        <title>Wish sent · WishVerse</title>
        <button
          className={css.sentClose}
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <span aria-hidden="true">×</span>
        </button>
        <div className={css.mark}>
          <Lotus />
          <Check size={22} />
        </div>
        <h1 tabIndex={-1} ref={heading}>
          Your wish is sent!
        </h1>
        <p>
          Your card is sealed for <bdi>{profile.name}</bdi>.
        </p>
        <p className={css.sentPrompt}>
          Make your own WishVerse card next, or create a page to collect cards from your friends.
        </p>
        <div className={css.privacy}>
          <LockKeyhole size={15} />
          {sealedUntil(profile.revealAt)}
        </div>
        <Link to="/cards" className={`${shell.cta} ${css.sentCta}`}>
          Make my own card
          <ArrowRight size={18} />
        </Link>
        <Link
          to={owner ? pagePath(owner.username) : "/register"}
          className={`${shell.textLink} ${css.sentLink}`}
        >
          {owner ? "Go to my page" : "Create my WishVerse page"}
        </Link>
        <Link className={`${shell.textLink} ${css.sentLink}`} to={pagePath(profile.username)}>
          Back to @{profile.username}
        </Link>
      </motion.dialog>
    </>
  );
}

function Composer({ profile }: { profile: Profile }) {
  const sending = useRef(false);
  const [attaching, lock] = useState(false);
  const [receipt, setReceipt] = useState<Receipt>();

  const [art, change] = useState(designs[0]);
  const [clue, setClue] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const {
    register,
    watch,
    handleSubmit,
    setValue,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<WishInput>({
    resolver: zodResolver(wishInput),
    defaultValues: {
      category: "New Year wish",
      shape: "sky",
      colour: "amber",
      name: "",
      message: "Wishing you a bright and beautiful New Year!",
    },
  });
  const [colour, message] = watch(["colour", "message"]);
  async function send(data: WishInput) {
    if (attaching || sending.current) return;
    sending.current = true;
    try {
      const lantern = await api.send(profile.username, {
        ...data,
        card: art,
        clue: clue && data.clue ? data.clue : undefined,
      });
      setReceipt({
        lantern,
        card: art,
        origin: preview.current?.getBoundingClientRect(),
      });
    } catch (error) {
      sending.current = false;
      const status = statusOf(error);
      const message =
        status === 403 || status === 422
          ? "This lake is not accepting this card."
          : status === 404
            ? "This page is no longer available. Check the link with your friend."
            : status === 429
              ? "Too many wishes at once. Please wait a moment and try again."
              : status === 504
                ? "No confirmation received. Check that the original page is still open."
                : "We couldn’t send your wish. Check your connection and try again.";
      setError("root", { message });
    }
  }
  if (receipt)
    return <Sent receipt={receipt} profile={profile} onClose={() => setReceipt(undefined)} />;
  return (
    <form
      className={css.composer}
      noValidate
      method="post"
      onSubmit={handleSubmit(send)}
      aria-labelledby="write-title"
      aria-busy={isSubmitting}
    >
      <title>{`A card for ${profile.name} · WishVerse`}</title>
      <fieldset className={css.letter} disabled={isSubmitting}>
        <Link className={css.back} to={pagePath(profile.username)}>
          <ArrowLeft size={16} />
          Back to @{profile.username}
        </Link>
        <h1 id="write-title">
          A card for <bdi>{profile.name}</bdi>
        </h1>
        <div ref={preview}>
          <CardEditor
            standalone
            art={art}
            change={change}
            name={clue ? "" : watch("name")}
            message={message}
          />
          <p className={css.help}>Only the river object floats. The card stays inside the seal.</p>
        </div>
        <div>
          <label htmlFor="wish">Card greeting · {message.length} / 500</label>
          <div className={css.input}>
            <textarea
              id="wish"
              rows={4}
              maxLength={500}
              placeholder="Happy New Year!"
              {...register("message", {
                setValueAs: (value) => (value.trim() ? value : "Happy New Year!"),
              })}
            />
          </div>
        </div>
      </fieldset>
      <fieldset className={css.design} disabled={isSubmitting}>
        <div>
          <label htmlFor="sender">Your name</label>
          <div className={css.input}>
            <UserRound size={18} />
            <input
              id="sender"
              required
              autoComplete="name"
              placeholder="How they know you"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              {...register("name")}
            />
          </div>
          {errors.name && (
            <p className={css.error} id="name-error">
              {errors.name.message}
            </p>
          )}
        </div>
        <fieldset>
          <legend>Wish category</legend>
          <div className={css.categories}>
            {categories.map((value) => {
              const Icon = categoryIcons[value];
              return (
                <label key={value}>
                  <input type="radio" value={value} {...register("category")} />
                  <span>
                    <Icon size={18} />
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <Attachments
          photo={watch("photo")}
          voice={watch("voice")}
          set={setValue}
          busy={attaching}
          lock={lock}
        />
        <div>
          <button
            className={css.toggle}
            type="button"
            aria-controls="clue-area"
            aria-expanded={clue}
            onClick={() => setClue((v) => !v)}
          >
            <Lightbulb size={17} />
            {clue ? "Guessing clue" : "Add a guessing clue"}
            <span>Optional</span>
            {clue ? <Minus size={18} /> : <Plus size={18} />}
          </button>
          <div hidden={!clue} id="clue-area">
            <div className={css.input}>
              <Eye size={18} />
              <input
                aria-label="Guessing clue"
                placeholder="We always sat on the last bench…"
                aria-describedby="clue-help"
                {...register("clue")}
              />
            </div>
            <p className={css.help} id="clue-help">
              A clue hides your name until they guess it or tap “Show name”.
            </p>
          </div>
        </div>
        {(art.float === "Lantern" || (!art.float && !art.strokes.some((a) => !a.signature))) && (
          <div className={css.controls}>
            <fieldset>
              <legend>
                Lantern colour <span>{colour}</span>
              </legend>
              <div className={css.colours}>
                {colours.map((value) => (
                  <label key={value} title={value}>
                    <input type="radio" aria-label={value} value={value} {...register("colour")} />
                    <span style={{ background: shades[value] }}>
                      <Check size={17} strokeWidth={3} />
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Lantern shape</legend>
              <div className={css.shapes}>
                {shapes.map((value) => {
                  const Icon = shapeIcons[value];
                  return (
                    <label key={value}>
                      <input type="radio" value={value} {...register("shape")} />
                      <span>
                        <Icon size={18} />
                        {value}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}
        <div>
          {errors.root && (
            <p className={css.error} role="alert">
              {errors.root.message}
            </p>
          )}
          <button className={shell.cta} type="submit" disabled={isSubmitting || attaching}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" size={19} />
                Sending…
              </>
            ) : (
              <>
                <Send size={19} />
                {"Seal & send card"}
              </>
            )}
          </button>
          <div className={css.privacy}>
            <LockKeyhole size={14} />
            {sealedUntil(profile.revealAt)}
          </div>
        </div>
      </fieldset>
    </form>
  );
}

export default function WritePage() {
  const profile = useLoaderData<typeof profileLoader>();
  return <Composer key={profile.username} profile={profile} />;
}
