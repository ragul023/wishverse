import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import Float from "../components/Float";
import Lantern from "../components/Lantern";
import { useState, useRef } from "react";
import { Link } from "react-router";

import StylePicker from "../components/StylePicker";
import Greeting, { designs } from "../components/Greeting";
import style from "./Home.module.css";
import { ArrowRight, PenLine, ChevronLeft, ChevronRight } from "lucide-react";
import { Lotus } from "../components/Lake";
import { useShell } from "../app/Shell";
import { pagePath } from "../app/loaders";
import css from "../app/Shell.module.css";

export default function Home() {
  const { launch, owner } = useShell();
  const [index, choose] = useState(0);
  const wrap = (n: number) => (n + designs.length) % designs.length;
  const [count, setCount] = useState(0);
  return (
    <>
      <div className={style.first}>
        <section className={style.hero}>
          <div className={style.copy}>
            <div className={css.year}>
              <span />
              New Year 2027
              <span />
            </div>
            <h1>
              A sky full of
              <br />
              <em>wishes</em>
            </h1>
            <p>
              Send a New Year card, then sail down a river of wishes from your favourite people.
            </p>
            <div className={style.buttons}>
              <Link className={css.cta} to={`/cards?style=${index}`}>
                <PenLine size={19} />
                Make a card
              </Link>
              <Link className={css.preview} to={owner ? pagePath(owner.username) : "/register"}>
                {owner ? "My page" : "Create my page"}
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
          <div className={style.gallery} aria-label="New Year card designs">
            <div className={style.deck}>
              {[-1, 1, 0].map((offset) => {
                const i = wrap(index + offset),
                  art = designs[i];
                const card = (
                  <Greeting
                    art={art}
                    message="May your year be filled with love, laughter & little miracles."
                    name="With love, Nila"
                  />
                );
                return offset === 0 ? (
                  <Link
                    key={i}
                    to={`/cards?style=${index}`}
                    aria-label={`Customise ${art.theme} card`}
                    className={style.front}
                  >
                    {card}
                  </Link>
                ) : (
                  <button
                    key={i}
                    aria-label={`Show ${art.theme} card`}
                    className={offset < 0 ? style.left : style.right}
                    onClick={() => choose(i)}
                  >
                    {card}
                  </button>
                );
              })}
            </div>
            <div className={style.switcher}>
              <button aria-label="Previous card" onClick={() => choose(wrap(index - 1))}>
                <ChevronLeft />
              </button>
              <StylePicker art={designs[index]} compact choose={choose} />
              <button aria-label="Next card" onClick={() => choose(wrap(index + 1))}>
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        <button
          className={css.bottom}
          onClick={() => {
            launch();
            setCount((n) => n + 1);
          }}
        >
          <span />
          <Lotus />
          Release a lantern
          <span />
        </button>
        <span role="status" className="sr-only">
          {count > 0 && `Lantern ${count} released`}
        </span>
      </div>
      <div className={style.story}>
        {chapters.map((step, i) => (
          <Chapter key={step[0]} step={step} index={i} art={index} />
        ))}
      </div>
    </>
  );
}
const chapters = [
  [
    "Create",
    "A card in your handwriting",
    "Choose a design, draw on the cover and turn the page for a longer note.",
    "Make a card",
    "/cards",
  ],
  [
    "Send",
    "A secret on the water",
    "Seal the card inside a lantern, a paper boat or a drawing of your own.",
    "Choose a surprise",
    "/cards",
  ],
  [
    "Discover",
    "Follow the lights",
    "Sail from Marina at sunset to a midnight celebration. Each light holds a wish.",
    "Open my inbox",
    "/inbox",
  ],
  [
    "Remember",
    "A jar of memories",
    "Keep your favourite wishes together and share the year in numbers.",
    "Start my WishVerse",
    "/register",
  ],
];
function Chapter({ step, index, art }: { step: string[]; index: number; art: number }) {
  const { paused, owner } = useShell();
  const target = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [95, 0, -115]),
    rotateY = useTransform(scrollYProgress, [0, 0.45, 1], [index === 0 ? 75 : -28, 0, 26]),
    scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.6, 1, 1.08]);
  return (
    <section className={style.chapter} ref={target}>
      <motion.div style={paused || reduced ? {} : { y, rotateY, scale }}>
        {index === 0 ? (
          <Greeting art={designs[art]} message="Here’s to more mornings by the sea." name="Nila" />
        ) : index === 1 ? (
          <Lantern shape="sky" colour="amber" />
        ) : index === 2 ? (
          <Float kind="Paper boat" />
        ) : (
          <div className={style.jar}>
            {(["Star", "Lotus", "Balloon", "Gift", "Butterfly"] as const).map((kind, i) => (
              <div
                key={kind}
                style={{
                  top: [16, 54, 27, 57, 36][i] + "%",
                  left: [22, 6, 60, 52, 31][i] + "%",
                  animationDelay: -i + "s",
                }}
              >
                <Float kind={kind} />
              </div>
            ))}
          </div>
        )}
      </motion.div>
      <div>
        <small>
          0{index + 1} · {step[0]}
        </small>
        <h2>{step[1]}</h2>
        <p>{step[2]}</p>
        <Link
          className={css.cta}
          to={
            index === 2
              ? owner
                ? "/inbox"
                : "/register"
              : index === 3 && owner
                ? "/jar"
                : step[4] === "/cards"
                  ? `/cards?style=${art}`
                  : step[4]
          }
        >
          {index === 2 && !owner
            ? "Create my page"
            : index === 3 && owner
              ? "My memory jar"
              : step[3]}
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
