import { useId, type ReactNode, type Ref } from "react";
import { Heart, Star, Flower2, Sparkles, Flame, PartyPopper } from "lucide-react";
import Scenery from "./Scenery";
import { themes, avatars, type Artwork } from "../api/types";
import css from "./Greeting.module.css";

export const designs: Artwork[] = themes.map((theme, i) => ({
  theme,
  avatar: avatars[i % avatars.length],
  strokes: [],
}));
export function Buddy({
  animal,
  mood,
}: {
  mood?: Artwork["mood"];
  animal: NonNullable<Artwork["avatar"]>;
}) {
  const panda = animal === "Panda",
    cat = animal === "Kitten",
    bunny = animal === "Bunny";
  const fur = cat ? "#ffb059" : animal === "Bear" ? "#bc734c" : "#fff9ef",
    paw = panda ? "#21203b" : fur;
  return (
    <svg viewBox="0 0 200 210" aria-hidden="true">
      <ellipse cx="100" cy="193" rx="76" ry="10" fill="#1c103e" opacity=".23" />
      <ellipse cx="100" cy="151" rx="58" ry="48" fill={fur} />
      {[false, true].map((r) => (
        <g key={String(r)} transform={r ? "translate(200 0) scale(-1 1)" : ""}>
          {cat ? (
            <>
              <path d="M28 91L28 27Q28 17 40 23L87 49" fill={fur} />
              <path d="M38 65V33L65 48" fill="#f98077" />
            </>
          ) : bunny ? (
            <g transform="rotate(-14 63 46)">
              <ellipse cx="63" cy="45" rx="21" ry="44" fill={fur} />
              <ellipse cx="63" cy="45" rx="12" ry="34" fill="#ffafac" />
            </g>
          ) : (
            <>
              <circle cx="46" cy="59" r="29" fill={paw} />
              <circle cx="46" cy="59" r="16" fill="#ffada8" />
            </>
          )}
        </g>
      ))}
      <path
        d="M100 36C151 36 177 69 177 106C177 142 138 153 100 153S23 142 23 106C23 69 49 36 100 36"
        fill={fur}
      />
      {cat && <path d="M79 39q7 31 12-2m6 0q5 41 11 0m5 0q3 33 11 2" fill="#e9823c" />}
      {[false, true].map((r) => (
        <g key={String(r)} transform={r ? "translate(200 0) scale(-1 1)" : ""}>
          {panda && (
            <ellipse cx="63" cy="96" rx="22" ry="26" transform="rotate(27 63 96)" fill={paw} />
          )}
          {mood === "Shy" || mood === "Laughing" ? (
            <path
              d={mood === "Shy" ? "M56 96q10 9 20 0" : "M56 96q10 -14 20 0"}
              fill="none"
              stroke="#281432"
              strokeWidth="5"
              strokeLinecap="round"
            />
          ) : (
            <g data-eye="">
              <circle cx="66" cy="95" r="11" fill="#241a2c" />
              <circle cx="63" cy="91" r="4.4" fill="white" />
              <circle cx="70" cy="99" r="2" fill="white" />
            </g>
          )}
          <ellipse cx="46" cy="119" rx="13" ry="7" fill="#ff91a0" />
          <path d="M41 117l-2 4m8-4-2 4m8-4-2 4" stroke="#ffd0c2" strokeWidth="2" />
          <ellipse cx="57" cy="182" rx="23" ry="18" fill={paw} />
        </g>
      ))}
      <path d="M93 105 Q100 100 107 105Q100 118 93 105" fill="#372236" />
      <path
        d={
          mood === "Surprised"
            ? "M95 118a5 6 0 1 0 10 0a5 6 0 1 0 -10 0"
            : mood === "Laughing"
              ? "M87 114q13 26 26 0Z"
              : "M87 114q6 9 13-3 7 12 13 3"
        }
        stroke="#372236"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M100 128L114 147 138 150 121 168 124 191 100 181 76 191 79 168 62 150 86 147Z"
        fill="#ffcf45"
        stroke="#fff09b"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <g fill={paw} stroke="#40233720" strokeWidth="2">
        <ellipse cx="56" cy="152" rx="24" ry="16" transform="rotate(22 56 152)" />
        <ellipse cx="144" cy="152" rx="24" ry="16" transform="rotate(-22 144 152)" />
      </g>
    </svg>
  );
}
export function Ink({
  strokes,
  activeStroke,
  activeStrokeRef,
}: {
  strokes: Artwork["strokes"];
  activeStroke?: Artwork["strokes"][number];
  activeStrokeRef?: Ref<SVGPolylineElement>;
}) {
  const id = useId();
  function line(
    stroke: Artwork["strokes"][number],
    key: number | "active",
    ref?: Ref<SVGPolylineElement>,
  ) {
    return (
      <polyline
        key={key}
        ref={ref}
        points={stroke.points}
        stroke={stroke.brush === "Rainbow" ? `url(#${id})` : stroke.colour}
        opacity={stroke.brush === "Watercolour" ? 0.45 : 1}
        strokeDasharray={stroke.brush === "Glitter" ? `1 ${stroke.width + 2}` : undefined}
        style={{
          filter: stroke.brush === "Neon" ? `drop-shadow(0 0 5px ${stroke.colour})` : undefined,
        }}
        strokeWidth={stroke.width}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );
  }
  return (
    <>
      {" "}
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="320" y2="400">
          {["#ff6472", "#ffe781", "#76ffc8", "#6cbbff", "#f58bff"].map((c, i) => (
            <stop key={c} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      {strokes.map((stroke, i) => line(stroke, i))}
      {activeStroke && line(activeStroke, "active", activeStrokeRef)}
    </>
  );
}
export default function Greeting({
  art,
  message,
  name,
  children,
}: {
  art: Artwork;
  message: string;
  name?: string;
  children?: ReactNode;
}) {
  const key = useId();
  return (
    <div className={`${css.card} ${css[art.theme]}`}>
      <svg viewBox="0 0 320 400" className={css.scene} aria-hidden="true">
        {art.theme === "Midnight" &&
          Array.from({ length: 26 }, (_, i) => (
            <path
              key={i}
              d="M160 198L140 -100H176Z"
              transform={`rotate(${(i * 360) / 26} 160 198)`}
              fill="#ffe1a0"
              opacity=".055"
            />
          ))}
        {art.theme !== "Midnight" && art.theme !== "Fireworks" && art.theme !== "Sunrise" ? (
          <Scenery theme={art.theme} />
        ) : art.theme === "Sunrise" ? (
          <>
            <circle cx="160" cy="221" r="86" fill="#fff2ac" />
            <path d="M0 245Q67 222 160 245T320 245V400H0" fill="#944965" />
            <path d="M0 259Q64 235 160 258T320 256V400H0" fill="#63274b" />
          </>
        ) : (
          [
            [40, 133],
            [276, 190],
            [276, 48],
            [38, 250],
          ].map(([x, y], i) => (
            <g key={i} opacity=".8" transform={`translate(${x} ${y}) scale(${i === 2 ? 0.55 : 1})`}>
              {Array.from({ length: 25 }, (_, j) => (
                <path
                  key={j}
                  d={`M0 -6V-${j % 2 ? 48 : 63}`}
                  transform={`rotate(${j * 14.4})`}
                  stroke={i === 1 ? "#ff9ca8" : "#ffd680"}
                  strokeWidth="1.2"
                  strokeDasharray="13 2 6 3 2 4"
                />
              ))}
            </g>
          ))
        )}
        {Array.from({ length: themes.indexOf(art.theme) < 3 ? 47 : 18 }, (_, i) => (
          <path
            key={i}
            d="M0 -7Q1 0 5 0Q0 1 0 7Q-1 0 -5 0Q0 -1 0 -7"
            fill="#fff2af"
            transform={`translate(${((i * 137) % 300) + 10} ${((i * i * 7 + 20) % 265) + 14}) scale(${i % 4 === 0 ? 1 : 0.38})`}
          />
        ))}
        <g fill="none" stroke="#ffdc89">
          <rect x="9" y="9" width="302" height="382" rx="12" />
          <rect x="13" y="13" width="294" height="374" rx="9" opacity=".5" />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              transform={`translate(${i % 2 ? 320 : 0} ${i > 1 ? 400 : 0}) scale(${i % 2 ? -1 : 1} ${i > 1 ? -1 : 1})`}
              d="M12 46Q14 15 37 21Q24 32 21 21Q16 13 46 12M18 33L33 18"
            />
          ))}
        </g>
        <defs>
          <linearGradient id={key} x2="0" y2="1">
            <stop stopColor="#fff6bf" />
            <stop offset="1" stopColor="#ffc05e" />
          </linearGradient>
        </defs>
        <g
          fill={`url(#${key})`}
          textAnchor="middle"
          fontFamily="Gloock,serif"
          stroke="#412036"
          strokeWidth="3"
          paintOrder="stroke"
        >
          {["Confetti", "Kites", "Disco", "Skyline", "Balloons"].includes(art.theme) ? (
            <g fontFamily="Figtree Variable,sans-serif" fontWeight="900">
              <text x="160" y="49" letterSpacing="5" fontSize="16">
                HAPPY NEW YEAR
              </text>
              <text x="160" y="112" fontSize="78" letterSpacing="-3">
                2027
              </text>
            </g>
          ) : ["Jasmine", "Lotus", "Sakura", "Hearts", "Moonlight"].includes(art.theme) ? (
            <>
              <text x="160" y="63" fontSize="36" fontStyle="italic">
                Best wishes
              </text>
              <text x="160" y="100" fontSize="20" letterSpacing="5">
                FOR 2027
              </text>
            </>
          ) : (
            <>
              <text x="160" y="66" fontSize="31">
                Happy New Year
              </text>
              <text x="160" y="113" fontSize="50">
                2027
              </text>
            </>
          )}
        </g>
      </svg>
      {art.avatar && (
        <div className={css.buddy}>
          <Buddy animal={art.avatar} mood={art.mood} />
        </div>
      )}
      {art.photos?.map((photo, i) => (
        <img
          key={i}
          src={photo}
          alt="Card memory"
          style={{
            position: "absolute",
            width: "31%",
            aspectRatio: "4/5",
            objectFit: "cover",
            border: "1cqw solid ivory",
            left: `${50 - art.photos!.length * 15 + 30 * i}%`,
            top: `${36 + (i % 2) * 5}%`,
            rotate: `${i % 2 ? 6 : -6}deg`,
          }}
        />
      ))}
      {art.decorations?.map(({ kind, x, y, size, rotation }, i) => {
        const Icon = {
          Heart,
          Star,
          Flower: Flower2,
          Sparkles,
          Lamp: Flame,
          Fireworks: PartyPopper,
        }[kind];
        return (
          <Icon
            key={i}
            style={{
              position: "absolute",
              left: x + "%",
              top: y + "%",
              width: size + "%",
              height: "auto",
              rotate: rotation + "deg",
              translate: "-50% -50%",
              filter: "drop-shadow(0 1px 2px #45233788)",
            }}
            fill={["Heart", "Flower"].includes(kind) ? "#ff7294" : "#ffaf32"}
            color="#fff0b0"
            strokeWidth={1.5}
          />
        );
      })}
      {art.effect &&
        art.effect !== "Still" &&
        Array.from({ length: 13 }, (_, i) => (
          <i
            className={css.fall}
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              animationDelay: -i * 0.53 + "s",
              background: art.effect === "Petals" ? "pink" : "#fff6ac",
              borderRadius: art.effect === "Petals" ? "80% 0" : "50%",
            }}
          />
        ))}
      {children ?? (
        <svg viewBox="0 0 320 400" className={css.scene}>
          <Ink strokes={art.strokes} />
        </svg>
      )}
      <div className={css.caption}>
        <div>{message}</div>
        <strong>{name}</strong>
      </div>
    </div>
  );
}
