import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import Float from "../components/Float";
import Lantern from "../components/Lantern";
import { useState, useRef } from "react";
import { Link } from "react-router";

import StylePicker from "../components/StylePicker";
import Greeting, { designs } from "../components/Greeting";
import style from "./Home.module.css";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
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
              Create a page to collect cards, or make a New Year card for someone special — no
              account needed.
            </p>
            <div className={style.buttons}>
              <Link className={css.cta} to={owner ? pagePath(owner.username) : "/register"}>
                {owner ? "My page" : "Create my page"}
                <ArrowRight size={18} />
              </Link>
              <Link className={style.secondary} to="/cards">
                Make a card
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
                  <div
                    key={i}
                    role="img"
                    aria-label={`${art.theme} New Year card preview`}
                    className={style.front}
                  >
                    {card}
                  </div>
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
    "A page full of wishes",
    "Create your page and invite your favourite people to send you a card.",
    "Create my page",
    "/register",
  ],
  [
    "Send",
    "A secret on the water",
    "Design and send a personal New Year card to someone special. No account needed.",
    "Make a card",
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
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [32, 0, -32]);
  return (
    <section className={style.chapter} ref={target}>
      <motion.div style={paused || reduced ? {} : { y }}>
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
            index === 2 ? (owner ? "/inbox" : "/register") : index === 3 && owner ? "/jar" : step[4]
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
