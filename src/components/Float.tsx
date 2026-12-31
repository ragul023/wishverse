import type { Artwork } from "../api";
import { Buddy } from "./Greeting";
export const friends = [
  "Elephant",
  "Panda",
  "Bunny",
  "Kitten",
  "Duck",
  "Red panda",
  "Peacock",
  "Monkey",
  "Bear",
  "None",
] as const;
export function Companion({ animal }: { animal: (typeof friends)[number] }) {
  if (animal === "None") return null;
  if (animal === "Panda" || animal === "Kitten" || animal === "Bear" || animal === "Bunny")
    return <Buddy animal={animal} />;
  const elephant = animal === "Elephant",
    bird = animal === "Peacock" || animal === "Duck",
    red = animal === "Red panda";
  const body = elephant
    ? "#98addf"
    : red
      ? "#db5e30"
      : animal === "Peacock"
        ? "#219eb4"
        : bird
          ? "#ffcf58"
          : "#aa6146";
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true">
      {animal === "Peacock" &&
        [-60, -30, 0, 30, 60].map((a) => (
          <g key={a} transform={`rotate(${a},80,110)`}>
            <ellipse cx="80" cy="57" rx="24" ry="57" fill="#167673" />
            <circle cx="80" cy="20" r="12" fill="#65dbaa" />
            <circle cx="80" cy="19" r="7" fill="#214683" />
          </g>
        ))}
      <ellipse cx="80" cy="118" rx="45" ry="37" fill={body} />
      {[-1, 1].map((i) => (
        <g key={i} transform={`translate(80 0) scale(${i} 1)`}>
          <ellipse cx="31" cy="141" rx="20" ry="14" fill={body} stroke="#23113e44" />
          {!bird && (
            <>
              <ellipse
                cx="50"
                cy="62"
                rx={elephant ? 29 : 24}
                ry={elephant ? 40 : 25}
                fill={body}
              />
              <ellipse cx="52" cy="62" rx="16" ry={elephant ? 28 : 16} fill="#ffacac" />
            </>
          )}
        </g>
      ))}
      <ellipse cx="80" cy="73" rx="56" ry="48" fill={body} />
      {[-1, 1].map((i) => (
        <g key={i} transform={`translate(80 0) scale(${i} 1)`}>
          {(red || animal === "Monkey") && (
            <ellipse cx="21" cy="78" rx="25" ry="27" fill="#ffe2bf" />
          )}
          <g data-eye="">
            <ellipse cx="22" cy="73" rx="8" ry="10" fill="#201636" />
            <circle cx="20" cy="69" r="3" fill="white" />
          </g>
          <ellipse cx="35" cy="89" rx="9" ry="5" fill="#ff8b91" />
        </g>
      ))}
      {elephant ? (
        <>
          <path
            d="M80 92q-6 50 21 26"
            fill="none"
            stroke="#788dc6"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d="M80 92q-6 49 21 25"
            fill="none"
            stroke={body}
            strokeWidth="15"
            strokeLinecap="round"
          />
        </>
      ) : bird ? (
        <path d="M60 88Q80 73 100 88Q80 108 60 88" fill="#ff8731" />
      ) : (
        <path d="M73 86q7 -4 14 0l-7 8Z M70 96q10 10 20 0" stroke="#361935" fill="#361935" />
      )}
      <path d="M41 42Q80 5 119 42L80 59Z" fill="#ffc54a" stroke="#ffeda4" strokeWidth="3" />
      <path d="M80 32l7 10-7 10-7-10Z" fill="#ca3656" />
    </svg>
  );
}
export default function Float({ kind }: { kind: Artwork["float"] }) {
  return (
    <svg
      viewBox="0 0 120 130"
      aria-hidden="true"
      stroke="#ffe8a5"
      strokeWidth="2"
      strokeLinejoin="round"
      fill="#ff9965"
    >
      {kind === "Bottle" ? (
        <g transform="rotate(22 60 65)">
          <path
            fill="#52cfceaa"
            d="M48 18h24v29q18 7 18 20v45q0 11-12 11H42q-12 0-12-11V67q0-13 18-20Z"
          />
          <path fill="#ba6947" d="M46 7h28l-3 17H49Z" />
          <path fill="#ffefb3" d="M44 61l22-5 10 51-22 6Z" />
          <path d="M49 84l21-5" stroke="#d64849" strokeWidth="6" />
        </g>
      ) : kind === "Paper boat" ? (
        <>
          <path d="M4 74l56 10 56-10-27 37H31Z" />
          <path fill="#fff3c8" d="M25 78L60 28l35 50-35 6Z" />
          <path d="M60 28v56l29 27" fill="none" />
        </>
      ) : kind === "Gift" ? (
        <>
          <path fill="#ca3656" d="M16 49h88v68H16z" />
          <path d="M10 40h100v22H10Z" />
          <path d="M60 40v77" strokeWidth="13" />
          <path d="M60 40Q6 30 32 12Q51 3 60 40Q69 3 88 12Q114 30 60 40" />
        </>
      ) : kind === "Star" ? (
        <path fill="#ffbf35" d="M60 10L76 47 116 52 86 80 94 120 60 99 26 120 34 80 4 52 44 47Z" />
      ) : kind === "Balloon" ? (
        <>
          <path d="M60 75q21 10 0 29t7 24" fill="none" />
          <path fill="#ff6595" d="M60 87C-38 31 41-16 60 25C79-16 158 31 60 87Z" />
        </>
      ) : kind === "Butterfly" ? (
        [-1, 1].map((n) => (
          <g key={n} transform={`translate(60 69) scale(${n},1)`}>
            <path fill="#b18bff" d="M0 0C54-92 74-7 32 4C62 50 2 57 0 0Z" />
            <path d="M0 0l40-26L23 2 0 10Z" />
            <path d="M0 0Q2-29 12-29" fill="none" />
          </g>
        ))
      ) : (
        [-60, 60, -30, 30, 0].map((a) => (
          <path
            key={a}
            transform={`rotate(${a} 60 104)`}
            fill="#ff7395"
            d="M60 104Q17 73 60 22Q103 73 60 104Z"
          />
        ))
      )}
    </svg>
  );
}
