import { memo, type CSSProperties } from "react";
import type { Lantern as LanternData } from "../api/types";
import Lantern from "./Lantern";
import css from "./Lake.module.css";

function random(n: number) {
  const x = Math.sin(n * 64.32 + 431) * 8531;
  return x - Math.floor(x);
}
export function Lotus() {
  return (
    <svg
      width="42"
      height="42"
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {[-62, -32, 0, 32, 62].map((a) => (
        <path key={a} transform={`rotate(${a} 30 45)`} d="M30 45Q11 30 30 7Q49 30 30 45Z" />
      ))}
      <path d="M10 47Q30 56 50 47M22 54H38" />
    </svg>
  );
}
function Tower() {
  return (
    <g fill="#110f29">
      <path d="M-56 4V-49H56V4M-58-47l-4-7H62l-4 7" />
      {Array.from({ length: 9 }, (_, i) => {
        const w = 53 - i * 3.4;
        return (
          <g key={i} transform={`translate(0 ${-53 - i * 14}) scale(${w / 53} 1)`}>
            <path d="M-53 0v-9l-6-5v-5l6 5h106l6-5v5l-6 5V0Z" />
            {[-45, -30, -15, 0, 15, 30, 45].map((x) => (
              <g key={x}>
                <path d={`M${x - 5} -12q5-13 10 0`} />
                <rect
                  x={x - 2}
                  y="-9"
                  width="4"
                  height="8"
                  fill={x === 0 ? "#ff9861" : "#32203b"}
                />
              </g>
            ))}
            <path d="M-55-12H55" stroke="#914050" />
          </g>
        );
      })}
      <path d="M-27-178q-7-16 9-18h36q16 2 9 18Z" />
      {[-21, -14, -7, 0, 7, 14, 21].map((x) => (
        <path key={x} d={`M${x - 2}-195l2-10 2 10Z`} />
      ))}
      <path d="M-10 0v-28q10-21 20 0V0" fill="#fe9858" />
    </g>
  );
}
export function Palm() {
  return (
    <g fill="#090c23">
      <path d="M-4 1Q4-95 30-147Q12-99 5 1" />
      {[0, 30, 60, 105, 145, 190, 225, 265, 310].map((a, i) => (
        <g key={a} transform={`translate(30 -145) rotate(${a}) scale(${0.65 + random(i) * 0.5})`}>
          <path d="M0 0Q38-41 74 5Q34-17 0 0" />
          {Array.from({ length: 18 }, (_, j) => (
            <path key={j} d={`M${j * 4} ${-j * (18 - j) * 0.18}l${j / 2 - 3} 10 4-9Z`} />
          ))}
        </g>
      ))}
    </g>
  );
}
export const skyline = (
  <g id="bank">
    <path
      fill="#473157"
      d="M0 405Q90 430 211 497T478 575L620 609 824 586 950 575 1100 510 1220 484 1377 390 1440 394V644H0"
    />
    {[0, 1].map((side) => (
      <g key={side} transform={side ? "translate(1440) scale(-1 1)" : ""}>
        <path
          fill="#251e44"
          d="M0 466Q90 469 144 515T310 551Q395 541 435 573T632 615L720 625V645H0"
        />
        {Array.from({ length: 170 }, (_, i) => (
          <circle
            key={i}
            cx={i * 4}
            cy={587 + i * 0.32 - random(i) * 10}
            r={14 + random(i + 4) * (40 - i * 0.24)}
            fill="#13132f"
          />
        ))}
        {[32, 86, 326, 371].map((x, i) => (
          <g key={x} transform={`translate(${x} 615) scale(${[1.36, 0.84, 0.49, 0.65][i]})`}>
            <Palm />
          </g>
        ))}
        <path d="M0 595L210 576 520 615 720 632V645H0" fill="#100f29" />
      </g>
    ))}
    {[
      [202, 1.04],
      [291, 0.56],
      [1072, 0.34],
      [1212, 0.59],
    ].map(([x, s]) => (
      <g key={x} transform={`translate(${x} 609) scale(${s})`}>
        <Tower />
      </g>
    ))}
    {Array.from({ length: 85 }, (_, i) => {
      const x = i * 17;
      const y = 597 + Math.min(x, 1440 - x) * 0.05;
      return (
        <g key={i} fill="#100e29">
          <rect x={x} y={y - random(i) * 21} width="23" height={46 - random(i) * 6} />
          <path d={`M${x} ${y}h18`} stroke="#b75a52" />
          {[0, 6].map((j) => (
            <rect
              key={j}
              x={x + 3 + j}
              y={y + 4}
              width="3"
              height="5"
              fill="#ffb65d"
              opacity={random(i + j)}
            />
          ))}
        </g>
      );
    })}
  </g>
);
const landingShore = (
  <g id="bank">
    <path
      fill="#473157"
      d="M0 548Q156 503 314 530T604 532Q764 492 938 526T1230 526Q1342 505 1440 530V644H0"
    />
    <path fill="#251e44" d="M0 579Q196 547 390 576T774 577Q988 543 1185 575T1440 574V644H0" />
    <path fill="#171833" d="M0 611Q240 582 480 609T960 610Q1210 582 1440 608V644H0" />
  </g>
);
const positions = [
  [13, 29, 8, -13],
  [24, 45, 3.7, 10],
  [5, 47, 2.2, -7],
  [31, 20, 2.5, 10],
  [76, 32, 4, -10],
  [87, 48, 9, 12],
  [95, 22, 2.8, 12],
  [72, 57, 2.4, 7],
  [29, 61, 1.6, -8],
  [59, 12, 1.3, -12],
  [18, 14, 1.3, 8],
  [63, 66, 1, 8],
  [40, 69, 1.4, -7],
  [80, 62, 1.6, 6],
  [36, 58, 0.9, 12],
  [67, 22, 1.2, -7],
];
const profilePositions = [
  [13, 31, 7.8, -10],
  [86, 43, 8.6, 11],
  [21, 50, 4, 10],
  [74, 25, 4.4, -7],
  [95, 22, 3, 9],
  [6, 54, 2.5, 6],
  [79, 57, 3.4, -9],
  [25, 20, 3, -7],
  [9, 17, 2, 9],
  [93, 60, 2.5, 5],
  [28, 60, 1.7, -10],
  [67, 63, 1.5, 9],
  [18, 14, 1.5, 9],
  [90, 29, 1.9, -9],
  [4, 38, 1.7, 9],
  [97, 40, 2.4, -8],
  [21, 34, 2.4, 6],
  [74, 44, 1.8, -6],
  [15, 57, 1.5, 9],
  [78, 36, 1.4, 5],
  [83, 26, 1.2, 8],
  [8, 44, 1.4, 9],
  [25, 42, 1.3, 5],
  [17, 43, 1.5, 9],
  [26, 53, 1.1, 8],
  [19, 62, 1.3, 5],
  [72, 53, 1.1, 9],
  [12, 45, 1.3, 9],
  [95, 51, 1.1, 5],
  [69, 18, 1.1, 8],
];
const mobilePositions = [
  [10, 23, 12],
  [91, 53, 12],
  [8, 51, 8],
  [80, 21, 8],
  [94, 27, 6],
  [8, 64, 6],
  [91, 65, 6],
  [25, 18, 5],
  [6, 36, 4],
  [95, 39, 4],
  [19, 59, 4],
  [80, 60, 4],
];
const glows = { amber: "#ff7322", rose: "#ff3263", jade: "#38efc1", violet: "#b065ff" };

function Lake({
  landing = false,
  released = [],
  lanterns,
}: {
  landing?: boolean;
  released?: number[];
  lanterns?: LanternData[];
}) {
  const layout = lanterns
    ? profilePositions.slice(0, lanterns.length)
    : landing
      ? [
          [4, 23, 4, -10],
          [47, 14, 3, 8],
          [96, 59, 4.8, 10],
          [53, 52, 1.9, 5],
          [33, 11, 1.3, 6],
          [94, 26, 2, -5],
        ]
      : positions;
  return (
    <div className={`${css.scene} ${landing ? css.home : ""}`} aria-hidden="true">
      <svg className={css.land} viewBox="0 0 1440 900" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#060e2a" />
            <stop offset=".38" stopColor="#202058" />
            <stop offset=".7" stopColor="#593777" />
            <stop offset=".88" stopColor="#b65378" />
            <stop offset="1" stopColor="#ffac69" />
          </linearGradient>
          <linearGradient id="water" x2="0" y2="1">
            <stop stopColor="#b95875" />
            <stop offset=".34" stopColor="#412d65" />
            <stop offset="1" stopColor="#080f28" />
          </linearGradient>
          <linearGradient id="light">
            <stop stopColor="#ff9045" stopOpacity="0" />
            <stop offset=".5" stopColor="#ffb84d" />
            <stop offset="1" stopColor="#ff9045" stopOpacity="0" />
          </linearGradient>
          <filter id="blur">
            <feGaussianBlur stdDeviation="5 2" />
          </filter>
        </defs>
        <rect width="1440" height="650" fill="url(#sky)" />
        {lanterns && <rect width="1440" height="650" fill="#040d2b" opacity="var(--night,0)" />}
        {Array.from({ length: landing ? 220 : 540 }, (_, i) => {
          const x = random(i) * 1440,
            y = random(i + 650) * 588;
          return (
            <path
              key={i}
              transform={`translate(${x} ${y}) scale(${i % 24 === 0 ? 1 : random(i + 10) * 0.32})`}
              d="M-5 0L-1-1 0-6 1-1 5 0 1 1 0 6-1 1Z"
              fill="#fff2bb"
              opacity={random(i + 30) * 0.82 + 0.18}
            />
          );
        })}
        {landing ? landingShore : skyline}
        <rect y="640" width="1440" height="260" fill="url(#water)" />
        {lanterns && (
          <rect y="640" width="1440" height="260" fill="#071334" opacity="var(--night,0)" />
        )}
        <use
          href="#bank"
          transform="translate(0 1280) scale(1 -1)"
          opacity=".64"
          filter="url(#blur)"
        />
        {Array.from({ length: landing ? 240 : 620 }, (_, i) => (
          <rect
            key={i}
            x={random(i) * 1440}
            y={640 + random(i + 200) * 260}
            width={4 + random(i + 7) * 78}
            height={random(i + 9) * 2.2}
            rx="1"
            fill={i % 3 ? "#0c1032" : "#cd98ef"}
            opacity={random(i + 60) * 0.32}
          />
        ))}
        {(landing
          ? [45, 202, 422, 723, 1072, 1360]
          : [45, 125, 202, 290, 422, 578, 723, 911, 1072, 1212, 1360]
        ).map((x, j) => (
          <g key={x} className={css.sheen} style={{ animationDelay: `-${j * 0.48}s` }}>
            {Array.from({ length: landing ? 18 : j === 6 ? 64 : 32 }, (_, i) => {
              const r = random(j * 12 + i);
              return (
                <rect
                  key={i}
                  x={x - (r + 0.14) * (16 + i * 1.4)}
                  y={641 + i * (j === 6 ? 4 : 3.3)}
                  width={(r + 0.4) * (18 + i * 1.5)}
                  height={1 + r * 2.6}
                  fill="url(#light)"
                  opacity={(1 - i / (j === 6 ? 72 : 33)) * 0.85}
                />
              );
            })}
          </g>
        ))}
      </svg>
      <div className={css.haze} />
      {[0, 1, 2].map((i) => (
        <i
          key={i}
          className={css.comet}
          style={{ left: 40 + i * 26 + "%", top: 7 + i * 5 + "%", animationDelay: -i * 3.4 + "s" }}
        />
      ))}
      {Array.from({ length: landing ? 14 : 48 }, (_, i) => (
        <i
          key={i}
          className={css.spark}
          style={{
            left: random(i) * 100 + "%",
            top: random(i + 24) * 100 + "%",
            animationDelay: -i * 0.71 + "s",
            animationDuration: 6 + random(i) * 8 + "s",
          }}
        />
      ))}
      <div className={css.moon} />
      {layout.map(([x, y, w, r], i) => {
        const light = lanterns?.[i];
        const [mx, my, mw] = mobilePositions[i] ?? [i % 2 ? 3 : 97, 16 + ((i - 12) % 18) * 3, 2.2];
        return (
          <div
            key={light?.id ?? i}
            className={light ? css.sealed : css.float}
            style={
              {
                left: x + "%",
                top: y + "%",
                width: `min(${w}vw,${w * 1.65}vh)`,
                rotate: r + "deg",
                animationDelay: -i * 0.73 + "s",
                "--mx": mx + "%",
                "--my": my + "%",
                "--mw": mw + "vw",
                "--glow": light ? glows[light.colour] : undefined,
              } as CSSProperties
            }
          >
            <Lantern colour={light?.colour} shape={light?.shape} />
          </div>
        );
      })}
      {(lanterns || landing) && <WaterLights count={landing ? 4 : 6} />}
      {released.map((n) => (
        <div className={css.launch} key={n} style={{ left: `${46 + (n % 3) * 4}%` }}>
          <Lantern />
        </div>
      ))}
    </div>
  );
}

function WaterLights({ count = 6 }: { count?: number }) {
  return (
    <>
      {[
        [11, 86, 8],
        [23, 77, 4],
        [83, 80, 5.5],
        [94, 91, 9],
        [3, 75, 3],
        [72, 74, 2.6],
      ]
        .slice(0, count)
        .map(([x, y, w], i) => (
          <div
            key={i}
            className={css.diya}
            style={{
              left: x + "%",
              top: y + "%",
              width: `min(${w}vw,${1.7 * w}vh)`,
              animationDelay: -i * 1.1 + "s",
            }}
          >
            <svg viewBox="0 0 110 100" overflow="visible">
              <ellipse cx="55" cy="77" rx="59" ry="6" fill="none" stroke="#fca164" opacity=".42" />
              <ellipse cx="55" cy="76" rx="72" ry="10" fill="none" stroke="#ffac68" opacity=".2" />
              <path
                d="M8 49Q55 65 102 49Q94 75 55 75Q16 75 8 49"
                fill="#98273f"
                stroke="#f68d44"
                strokeWidth="2"
              />
              <path
                d="M18 55Q55 87 92 55"
                stroke="#ffab48"
                fill="none"
                strokeWidth="3"
                strokeDasharray="3 4"
              />
              <ellipse cx="55" cy="51" rx="45" ry="5" fill="#ffb22e" />
              <g className={css.flame}>
                <path d="M56 51C28 49 57 18 52 3C64 18 77 48 56 51" fill="#ff9018" />
                <path d="M55 51Q41 46 55 23Q72 50 55 51" fill="#fff4a7" />
              </g>
              <path
                d="M33 81H80M28 85H68M45 90H79M36 95H63M49 101H65"
                fill="none"
                stroke="#ffb435"
                strokeWidth="2"
                opacity=".54"
              />
            </svg>
          </div>
        ))}
    </>
  );
}
export default memo(Lake);
