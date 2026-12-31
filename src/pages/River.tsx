import Settings, { useWorld, hue, Celebration, Recap } from "./World";
import Float, { Companion } from "../components/Float";
import { Fireworks } from "./Bursts";
import { memo, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronsDown, RotateCcw } from "lucide-react";
import type { OpenWish, RiverLight, Artwork } from "../api";
import { useShell } from "../app/Shell";
import Lantern from "../components/Lantern";
import { Palm, skyline } from "../components/Lake";
import { designs, Ink } from "../components/Greeting";
import WishDialog from "../components/WishDialog";
import css from "./River.module.css";

const heart =
  "160,286 141,269 86,218 65,188 62,161 70,144 88,132 111,131 133,141 160,168 183,140 209,130 232,133 251,151 258,171 247,201 224,227 160,286";
const star =
  "160,110 187,171 252,180 203,224 218,288 160,255 101,288 117,224 68,180 133,171 160,110";
function doodle(points: string, colour: string): Artwork["strokes"] {
  return [{ points, colour, width: 8 }];
}
const samples: OpenWish[] = [
  [
    "Nila",
    "May this year be as bright as the lights on our lake. I still remember the evening we walked along Marina Beach, trying to photograph the moon, only to find that every picture was blurry. I’m so glad we stayed until the lights came on.\n\nLet’s take more walks with nowhere to be, get caught in a little rain, and always make time for one more cup of tea. Happy New Year!",
  ],
  ["Kavi", "More late nights, long walks and laughter together."],
  ["Arun", "Here’s to our next sunrise at Marina Beach."],
  ["Diya", "I hope every little dream of yours finds its way."],
  ["Aadhya", "Thank you for making the ordinary days special."],
  ["Mithran", "May your year be filled with music and good friends."],
  ["Anu", "Let’s make another year of beautiful memories."],
  ["Ravi", "Here’s to the stories we’ll tell in December."],
  ["Jaya", "You make every day feel like a festival."],
  ["Surya", "Happy 2027! The best is still ahead of us."],
].map(([name, message], i) => {
  const strokes = i === 1 ? doodle(heart, "#ff83aa") : i === 3 ? doodle(star, "#ffcf58") : [];
  const design = designs[[0, 17, 7, 15, 4, 6, 5, 9, 16, 2][i]];
  return {
    id: `preview-${i}`,
    name,
    message,
    category: "New Year wish",
    hidden: false,
    favourite: false,
    shape: i % 3 === 0 ? "sky" : i % 3 === 1 ? "round" : "diamond",
    colour: (["amber", "rose", "jade", "amber", "violet", "rose", "jade", "amber"] as const)[i % 8],
    card: {
      ...design,
      float: (
        [
          "Lantern",
          "Drawing",
          "Bottle",
          "Drawing",
          "Paper boat",
          "Lotus",
          "Butterfly",
          "Gift",
          "Balloon",
          "Star",
        ] as const
      )[i],
      seal: (["Ruby", "Gold", "Jade"] as const)[i % 3],
      effect: i === 0 ? "Starlight" : "Still",
      avatar: strokes.length ? null : design.avatar,
      strokes,
    },
  };
});
const sampleLights = samples.map(({ id, shape, colour, card }) => ({
  id,
  shape,
  colour,
  float: card?.float,
  seal: card?.seal,
  drawing: card?.strokes,
}));
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const random = (i: number) => Math.abs(Math.sin(i * 482.1) * 5623) % 1;
const sky = (
  <svg viewBox="0 0 1440 660" preserveAspectRatio="none" className={css.sky}>
    {range(240).map((i) => (
      <circle
        key={i}
        cx={random(i) * 1440}
        cy={random(i + 800) * 560}
        r={i % 12 === 0 ? 2 : 1}
        fill="#ffe4bc"
        opacity={0.3 + random(i) * 0.7}
      />
    ))}
    {skyline}
  </svg>
);
const sea = (
  <svg className={css.sea} preserveAspectRatio="none" viewBox="0 0 1440 600">
    {range(680).map((i) => (
      <rect
        key={i}
        x={random(i) * 1440}
        y={random(i + 24) ** 2 * 600}
        width={6 + random(i + 6) * 94}
        height={1 + random(i + 19) * 2}
        rx="2"
        fill={i % 3 ? "#0b1235" : "#d6b3ff"}
        opacity={random(i + 44) * 0.23}
      />
    ))}
    {[91, 204, 370, 595, 745, 945, 1170, 1320].map((x, j) => (
      <g key={x} fill={j % 3 ? "#ffaf6a" : "#ffdc9f"}>
        {range(40).map((i) => (
          <rect
            key={i}
            x={x - random(i) * i * 2 - 6}
            y={i * 4.8}
            width={random(i + 34) * i * 2.4 + 9}
            height="2.6"
            rx="2"
            opacity={(1 - i / 40) * 0.65}
          />
        ))}
      </g>
    ))}
  </svg>
);
const bank = (
  <svg viewBox="0 0 380 310" overflow="visible">
    <path fill="#0a1026" d="M0 144Q108 141 163 213L377 295Q278 321 0 303" />
    <g transform="translate(131 260) scale(1.52)">
      <Palm />
    </g>
    <g transform="translate(214 275) scale(.85)">
      <Palm />
    </g>
    {range(24).map((i) => (
      <circle key={i} cx={i * 12} cy={222 + i * 3} r={12 + 25 * random(i)} fill="#10132d" />
    ))}
    <path d="M0 298Q190 310 353 300" stroke="#fda65c" strokeDasharray="4 16" strokeWidth="5" />
  </svg>
);
const lotus = (
  <svg viewBox="0 0 130 90">
    <ellipse fill="#122e42" cx="65" cy="65" rx="63" ry="15" />
    <ellipse cx="65" cy="71" rx="61" ry="15" stroke="#e6867f" fill="none" opacity=".6" />
    {[-60, -35, 0, 35, 60].map((a) => (
      <path
        key={a}
        transform={`rotate(${a} 65 66)`}
        d="M65 66Q31 43 65 10Q99 43 65 66"
        fill={a % 2 ? "#d84e83" : "#ff9b99"}
        stroke="#ffbf9c"
      />
    ))}
    <ellipse cx="65" cy="62" rx="19" ry="6" fill="#ffc453" />
    <path d="M65 62Q50 54 65 27Q81 54 65 62" fill="#fff6ae" />
  </svg>
);
const bow = (
  <svg viewBox="0 0 460 240">
    <defs>
      <linearGradient id="wood">
        <stop stopColor="#270f20" />
        <stop offset=".5" stopColor="#8e462d" />
        <stop offset="1" stopColor="#270f20" />
      </linearGradient>
    </defs>
    <path
      d="M0 240 Q90 68 230 6 Q370 68 460 240"
      fill="url(#wood)"
      stroke="#e29b55"
      strokeWidth="10"
    />
    <path
      d="M32 246 Q110 94 230 28 Q350 94 428 246"
      fill="#311527"
      stroke="#ae5c34"
      strokeWidth="8"
    />
    {range(6).map((i) => (
      <path
        key={i}
        d={`M${230 - 38 - i * 27} ${65 + 32 * i}h${76 + i * 54}`}
        stroke="url(#wood)"
        strokeWidth="29"
      />
    ))}
    <path d="M58 229H402" stroke="#d08240" strokeWidth="11" />
    <path d="M230 10L230 236" stroke="#ffcb66" strokeWidth="3" strokeDasharray="3 8" />
    <svg x="178" y="53" width="104" height="72" viewBox="0 0 130 90">
      <ellipse cx="65" cy="66" rx="50" ry="13" fill="#de7939" />
      <path d="M65 66Q34 55 65 6Q96 55 65 66" fill="#ffcf47" />
      <path d="M65 66Q51 50 65 32Q79 50 65 66" fill="#fffce0" />
    </svg>
  </svg>
);

function Light({ light }: { light: RiverLight }) {
  if (light.float && light.float !== "Lantern" && light.float !== "Drawing")
    return <Float kind={light.float} />;
  if (!light.drawing?.length) return <Lantern colour={light.colour} shape={light.shape} />;
  return (
    <svg viewBox="0 0 320 400">
      <Ink strokes={light.drawing} />
    </svg>
  );
}
const Floating = memo(function Floating({ light }: { light: RiverLight }) {
  return (
    <>
      <div className={css.lamp}>
        <Light light={light} />
      </div>
      <div className={css.mirror}>
        <Light light={light} />
      </div>
    </>
  );
});
interface Props {
  lights: RiverLight[];
  onOpen: (light: RiverLight) => void;
  read: string[];
  tools?: ReactNode;
  advance?: { current: (() => void) | null };
  preview?: boolean;
  cards: OpenWish[];
}
export function Journey({ lights, onOpen, read, tools, preview, cards, advance }: Props) {
  const { paused, owner } = useShell();
  const settings = useWorld(preview ? "@preview" : owner!.username),
    w = settings.world;
  const reduce = useReducedMotion() || paused || w.lite;
  const [intro, show] = useState(!preview);
  const [touch, tap] = useState<{ x: number; y: number; id: number }>();
  const scroller = useRef<HTMLDivElement>(null);
  const [pos, scroll] = useState(0);
  const index = Math.min(lights.length - 1, Math.round(pos));
  const p = reduce ? index : Math.min(lights.length - 1, pos);
  const turn = Math.sin(p * 1.7);
  const progress = p / Math.max(1, lights.length - 1),
    chapter = Math.round(progress * 4);
  const location = [
    "Marina sunset",
    "Village lights",
    "Temple festival",
    "Lotus forest",
    "Midnight",
  ][chapter];
  const active = useMemo(() => {
    const ids = new Set(lights.map((l) => l.id));
    return cards.filter((c) => ids.has(c.id));
  }, [lights, cards]);
  function openCurrent() {
    if (advance) advance.current = () => go(Math.min(index + 1, lights.length - 1));
    onOpen(lights[index]);
  }
  function go(i: number) {
    const el = scroller.current!;
    el.scrollTo({ top: i * el.clientHeight, behavior: reduce ? "instant" : "smooth" });
  }
  return (
    <div
      className={`${css.track} ${reduce ? css.still : ""}`}
      ref={scroller}
      tabIndex={0}
      aria-label="Wish river. Scroll or use the arrow buttons to travel."
      onScroll={(e) =>
        scroll(Math.max(0, e.currentTarget.scrollTop / e.currentTarget.clientHeight))
      }
      onKeyDown={(e) => {
        if ((e.target as Element).closest("dialog")) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          go(index + (e.key === "ArrowDown" ? 1 : -1));
        }
      }}
    >
      <title>River of wishes · WishVerse</title>
      <div
        className={css.stage}
        onPointerDown={(e) => {
          if (
            !reduce &&
            e.clientY > innerHeight * 0.4 &&
            !(e.target as Element).closest("button,a,dialog")
          )
            tap({ x: e.clientX, y: e.clientY, id: e.timeStamp });
        }}
      >
        {intro && (
          <Celebration
            name={preview ? "traveller" : owner!.name}
            total={lights.length}
            quiet={!!reduce}
            done={() => show(false)}
          />
        )}
        <div className={css.toolbar}>
          <Settings {...settings}>
            <button
              onClick={(e) => {
                e.currentTarget.closest("dialog")?.close();
                go(0);
                show(true);
              }}
            >
              Replay intro
            </button>
          </Settings>
          <Recap cards={active} total={lights.length} />
        </div>
        <div
          className={css.world}
          aria-hidden="true"
          style={{ filter: `hue-rotate(${hue[w.theme] + Math.sin(progress * 6) * 18}deg)` }}
        >
          <div className={css.night} style={{ opacity: progress * 0.85 }} />
          <div className={css.moon} style={{ left: 72 - 15 * Math.sin(p * 0.37) + "%" }} />
          <div
            className={css.horizon}
            style={{ transform: `translateX(${turn * 6}%) scale(${1 + 0.08 * Math.sin(p * 0.8)})` }}
          >
            {sky}
          </div>
          <div className={css.water}>{sea}</div>
          {touch && (
            <i className={css.touch} key={touch.id} style={{ left: touch.x, top: touch.y }} />
          )}
          {chapter < 3 && (
            <svg
              className={css.village}
              viewBox="0 0 1000 240"
              style={{ opacity: Math.min(1, progress * 8), scale: 1 + progress * 0.4 }}
            >
              {[45, 150, 270, 635, 747, 875].map((x, i) => (
                <g transform={`translate(${x} 208)`} key={x}>
                  <path d="M0 0V-44l45 -32 45 32V0Z" fill="#271639" />
                  <path d="M14 -24h15m21 0h17" strokeWidth="19" stroke="#ffcb77" />
                  {i === 4 &&
                    range(8).map((j) => (
                      <path
                        key={j}
                        d={`M${j * 5} ${-55 - j * 17}h${90 - j * 10}l-5 -14H${5 + j * 5}Z`}
                        fill="#271639"
                        stroke="#ffbe66"
                      />
                    ))}
                </g>
              ))}
              <path d="M-20 233Q500 80 1020 233" fill="none" stroke="#17132b" strokeWidth="25" />
              <path
                d="M-20 226Q500 73 1020 226"
                fill="none"
                stroke="#ffcd78"
                strokeWidth="6"
                strokeDasharray="4 12"
              />
            </svg>
          )}
          {!w.lite &&
            range(22).map((i) => {
              const t = (i / 22 + p * 0.15) % 1;
              return (
                <i
                  key={i}
                  className={css.wave}
                  style={{
                    left: 50 + (random(i) - 0.5) * 120 * t + "%",
                    top: 40 + t * t * 65 + "%",
                    scale: t * 1.6,
                    opacity: t * 0.6,
                  }}
                />
              );
            })}
          {range(w.lite ? 4 : 10).map((i) => {
            const side = i % 2 ? 1 : -1,
              t = (i / 10 + p * 0.145) % 1;
            return (
              <div
                key={i}
                className={css.bank}
                style={{
                  top: 39 + t * t * 51 + "%",
                  left: 50 + side * (10 + t * t * 98) + turn * 10 * (1 - t) + "%",
                  transform: `translate(${side === 1 ? 0 : -100}%,-98%) scale(${side === 1 ? -t : t},${t})`,
                  transformOrigin: side === 1 ? "left bottom" : "right bottom",
                  opacity: Math.min(1, t * 3),
                }}
              >
                {bank}
              </div>
            );
          })}
          {range(w.lite ? 6 : chapter === 3 ? 48 : 26).map((i) => {
            const t = (i / (chapter === 3 ? 48 : 26) + p * 0.18) % 1;
            return (
              <div
                key={i}
                className={css.flower}
                style={{
                  top: 40 + t * t * 65 + "%",
                  left:
                    50 +
                    (i % 2 ? 1 : -1) * (10 + t * (26 + random(i) * 41)) +
                    turn * 10 * (1 - t) +
                    "%",
                  scale: t * 1.32,
                  opacity: Math.min(t * 3, 1),
                }}
              >
                {lotus}
              </div>
            );
          })}
        </div>
        {!reduce && [4, 5, 6, 7].includes(w.theme) && (
          <div className={css.weather} aria-hidden="true">
            {range(32).map((i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  animationDelay: -random(i) * 12 + "s",
                  animationDuration: 7 + random(i) * 5 + "s",
                  width: w.theme === 4 ? 10 : 4,
                  background: w.theme === 4 ? "#ffbad8" : w.theme === 7 ? "#66ffef" : "white",
                  borderRadius: w.theme === 4 ? "80% 0" : "50%",
                }}
              />
            ))}
          </div>
        )}
        {((intro && !reduce) || chapter === 4) && <Fireworks />}
        {tools}
        <div className={css.heading}>
          <small>
            {preview ? "Preview · " : ""}
            {location} · 2027
          </small>
          <h1 style={w.title && w.title.length > 15 ? { fontSize: "min(5.8vw,7vh)" } : undefined}>
            {w.title || (
              <>
                River of <em>wishes</em>
              </>
            )}
          </h1>
        </div>
        {lights.slice(Math.max(index - 1, 0), index + 5).map((light, j) => {
          const i = Math.max(index - 1, 0) + j,
            d = i - p,
            t = 1 / (1 + Math.max(-0.55, d) * 0.81);
          const x =
            50 + Math.sin(d * 1.9 + i * 0.3) * Math.min(1, Math.abs(d)) * 25 + (d < 0 ? d * 36 : 0);
          return (
            <button
              key={light.id}
              tabIndex={index === i ? 0 : -1}
              className={css.light}
              style={{
                left: x + "%",
                top: 39 + 19 * t * t + "%",
                scale: t,
                opacity: Math.max(0, Math.min(1, 4 - d, (d + 0.56) * 4)),
                zIndex: 6 - j,
                pointerEvents: d < -0.5 ? "none" : "auto",
              }}
              aria-label={`Open wish ${i + 1}`}
              onClick={() => (i === index ? openCurrent() : go(i))}
            >
              <Floating light={light} />
            </button>
          );
        })}
        <div
          className={css.boat}
          aria-hidden="true"
          style={{ left: 50 + turn * 5 + "%", rotate: turn * 4 + "deg" }}
        >
          <div className={css.paddle} />
          <div className={css.paddle} />
          <div
            className={css.hull}
            style={{
              filter: `hue-rotate(${w.boat === "Jade" ? 135 : w.boat === "Indigo" ? 225 : 0}deg)`,
            }}
          >
            {bow}
          </div>
          <div key={index} className={css.friend}>
            <Companion animal={w.animal} />
          </div>
        </div>
        <div className={css.controls}>
          <button onClick={() => go(index - 1)} disabled={!index} aria-label="Previous wish">
            <ArrowUp />
          </button>
          <button className={css.open} onClick={() => openCurrent()}>
            {read.includes(lights[index].id) ? "Read again" : "Open wish"} · {index + 1} /{" "}
            {lights.length}
          </button>
          <button
            aria-label={index === lights.length - 1 ? "Restart journey" : "Next wish"}
            onClick={() => go((index + 1) % lights.length)}
          >
            {index === lights.length - 1 ? <RotateCcw /> : <ArrowDown />}
          </button>
        </div>
        <p className={css.hint}>
          {index === lights.length - 1 ? (
            "End of the river"
          ) : (
            <>
              <ChevronsDown size={17} />
              Scroll to sail
            </>
          )}
        </p>
      </div>
      <div className={css.stops} aria-hidden="true">
        {lights.map((light) => (
          <div key={light.id} />
        ))}
      </div>
    </div>
  );
}
export default function Preview() {
  const { paused } = useShell();
  const advance = useRef<(() => void) | null>(null);
  const [selected, select] = useState<OpenWish>();
  const [read, mark] = useState<string[]>([]);
  return (
    <>
      <Journey
        lights={sampleLights}
        preview
        advance={advance}
        cards={samples.filter((s) => read.includes(s.id))}
        read={read}
        onOpen={(l) => select(samples.find((s) => s.id === l.id))}
        tools={
          <Link className={css.make} to="/cards">
            Make a card
          </Link>
        }
      />
      {selected && (
        <WishDialog
          next={() => {
            select(undefined);
            advance.current?.();
          }}
          sample={selected}
          light={sampleLights.find((l) => l.id === selected.id)}
          muted={false}
          quiet={paused}
          id={selected.id}
          read={read.includes(selected.id)}
          onRead={() =>
            mark((prev) => (prev.includes(selected.id) ? prev : [...prev, selected.id]))
          }
          close={() => select(undefined)}
        />
      )}
    </>
  );
}
