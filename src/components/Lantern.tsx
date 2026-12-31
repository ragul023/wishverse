import { useId } from "react";
import type { Lantern as LanternData } from "../api/types";

const palette = {
  amber: ["#ffdd61", "#ff8d21", "#eb4921", "#bf4116"],
  rose: ["#ffb895", "#fc506e", "#d72250", "#991738"],
  jade: ["#adffc7", "#27ccb2", "#087c92", "#08566e"],
  violet: ["#f5beff", "#b778ff", "#7641d2", "#522295"],
};
const contours = {
  sky: "M6 20Q60 0 114 20Q119 72 97 130Q60 145 23 130Q1 72 6 20",
  round: "M36 13C-16 31 -6 117 34 134Q60 141 86 134C126 117 136 31 84 13Z",
  diamond: "M44 10H76L120 72L80 136H40L0 72Z",
};
export default function Lantern({
  shape = "sky",
  colour = "amber",
}: Partial<Pick<LanternData, "shape" | "colour">>) {
  const [light, mid, edge, ink] = palette[colour];
  const id = useId();
  return (
    <svg viewBox="0 0 120 173" overflow="visible">
      <defs>
        <radialGradient id={id} cy="76%" r="80%">
          <stop stopColor="#fffec7" />
          <stop offset=".32" stopColor={light} />
          <stop offset=".72" stopColor={mid} />
          <stop offset="1" stopColor={edge} />
        </radialGradient>
        <linearGradient id={id + "e"}>
          <stop stopColor="#ad261a" />
          <stop offset=".2" stopColor="#ff9633" />
          <stop offset=".5" stopColor="#ffe38a" />
          <stop offset=".87" stopColor="#ff9633" />
          <stop offset="1" stopColor="#ad261a" />
        </linearGradient>
        <clipPath id={id + "c"}>
          <path d={contours[shape]} />
        </clipPath>
      </defs>
      <g stroke="#ffac40" fill="#fa6826">
        <path d="M60 130v29m-4-9 4-6 4 6-4 6zM56 170l4-14 4 14Z" />
        <path d="M29 130q31 43 62 0" fill="none" />
      </g>
      <g clipPath={`url(#${id}c)`}>
        <rect width="120" height="140" fill={`url(#${id})`} />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(120 0) scale(-1 1)" : ""}>
            <path
              d={shape === "diamond" ? "M45 8L25 72L45 140H0V0Z" : "M0 10H27Q24 67 38 140H0"}
              fill={edge}
              opacity=".34"
            />
            <path
              d={
                shape === "diamond" ? "M45 8L25 72L45 140" : "M27 13Q24 67 38 140M9 20Q8 78 26 132"
              }
              stroke={light}
              fill="none"
              opacity=".64"
            />
          </g>
        ))}
        {Array.from({ length: 20 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${20 + i * 6} q60 ${i - 8} 120 0`}
            stroke={ink}
            opacity=".13"
            fill="none"
          />
        ))}
        <g fill="none" stroke={ink} opacity=".67" strokeWidth="1.4">
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 45} 60 72)`}>
              <path d="M60 71Q45 61 60 48Q75 61 60 71ZM57 47L60 42L63 47" />
              <circle cx="60" cy="38" r="1" />
            </g>
          ))}
          <circle cx="60" cy="72" r="5" fill="#ffdb58" />
        </g>
        <path d="M0 32Q60 14 120 32V0H0ZM0 112Q60 139 120 112V142H0" fill={edge} opacity=".72" />
        <path
          d="M0 25Q60 6 120 25M0 118Q60 146 120 118"
          fill="none"
          stroke={`url(#${id}e)`}
          strokeWidth="5"
        />
        <path
          d="M0 36Q60 18 120 36M0 108Q60 134 120 108"
          stroke={ink}
          fill="none"
          strokeWidth="2"
          strokeDasharray="2 3"
        />
      </g>
      <ellipse cx="60" cy="135" rx={shape === "sky" ? 33 : 21} ry="4" fill="#ffdf70" />
    </svg>
  );
}
