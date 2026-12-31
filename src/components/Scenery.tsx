import type { Artwork } from "../api/types";
const seq = (count: number) => Array.from({ length: count }, (_, i) => i);
const gold = "#ffdc87";
const colours = ["#ff7998", gold, "#8de6d2", "#bba0ff", "#ff9255"];
function Flower({ colour, petals = 8 }: { colour: string; petals?: number }) {
  return (
    <g>
      {seq(petals).map((i) => (
        <ellipse
          key={i}
          transform={`rotate(${(360 * i) / petals})`}
          cy="-12"
          rx="7"
          ry="13"
          fill={colour}
          stroke="#ffde9c"
          strokeWidth=".7"
        />
      ))}
      <circle r="6" fill="#ffab35" />
    </g>
  );
}
function Lamp() {
  return (
    <g>
      <circle cy="-14" r="34" fill="#ffae231f" />
      <path fill="#ffe397" d="M0 0Q-17 -7 1 -40Q16 -5 0 0" />
      <path fill="#ee6e23" d="M-27 -4Q0 41 27 -4Z" stroke={gold} strokeWidth="2" />
      <ellipse cy="-4" rx="27" ry="4" fill={gold} />
    </g>
  );
}
export default function Scenery({ theme }: { theme: Artwork["theme"] }) {
  switch (theme) {
    case "Kolam":
      return (
        <g transform="translate(160 202) rotate(45)" fill="none" stroke="#fff2ce" strokeWidth="2">
          {seq(7).map((i) => (
            <g key={i} transform={`translate(0 ${i * 32 - 96})`}>
              {seq(7).map((j) => (
                <circle key={j} cx={j * 32 - 96} r="2" fill="#ffce64" />
              ))}
              <ellipse rx="113" ry="13" />
              <ellipse
                transform={`rotate(90) translate(${96 - i * 32} ${96 - i * 32})`}
                rx="113"
                ry="13"
              />
            </g>
          ))}
        </g>
      );
    case "Deepam":
      return (
        <>
          {[35, 68, 252, 285].map((x, i) => (
            <g key={i} transform={`translate(${x} ${i === 0 || i === 3 ? 130 : 205}) scale(.82)`}>
              <path d="M0 -50V-260" stroke={gold} strokeWidth="3" strokeDasharray="3 5" />
              <Lamp />
            </g>
          ))}
          {seq(7).map((i) => (
            <g key={i} transform={`translate(${22 + i * 46} 279) scale(.73)`}>
              <Lamp />
            </g>
          ))}
        </>
      );
    case "Lotus":
      return (
        <>
          {[0, 320, 160].map((x, i) => (
            <g key={x} transform={`translate(${x} 290) scale(${i === 2 ? 1.6 : 1.2})`}>
              {[-75, -50, -25, 0, 25, 50, 75].map((a, j) => (
                <path
                  key={a}
                  transform={`rotate(${a})`}
                  d="M0 0Q-42 -37 0 -99Q42 -37 0 0"
                  stroke="#ffd1b6"
                  fill={j % 2 ? "#db528a" : "#ff9aab"}
                />
              ))}
            </g>
          ))}
        </>
      );
    case "Aurora":
      return (
        <>
          {seq(55).map((i) => (
            <path
              key={i}
              d={`M-10 ${110 + i * 2} C100 ${360 - i * 2} 160 ${i * 3 - 40} 330 ${70 + i * 2}`}
              stroke={i < 30 ? "#36ffd8" : "#aa82ff"}
              opacity=".22"
              fill="none"
              strokeWidth="2"
            />
          ))}
          <path d="M0 203L43 178L90 241L210 252L285 160L320 200V300H0" fill="#101b3e" />
        </>
      );
    case "Marina":
      return (
        <>
          <path d="M0 192Q65 174 160 201T320 186V400H0" fill="#09546b" />
          {seq(6).map((i) => (
            <path
              key={i}
              d={`M0 ${215 + i * 15}q40 -20 80 0t80 0t80 0t80 0`}
              stroke="#8de6d2"
              fill="none"
              opacity=".52"
            />
          ))}
          {[48, 262].map((x) => (
            <g key={x} transform={`translate(${x} 198)`}>
              <path d="M0 -85V0H-37Z M6 -63V0H38Z" fill="#fff2d6" />
              <path d="M-43 4H44L31 16H-30Z" fill="#ad3640" />
            </g>
          ))}
        </>
      );
    case "Moonlight":
      return (
        <>
          <path d="M87 112a43 43 0 1 0 32 66a49 49 0 0 1 -32 -66" fill="#fff5c4" />
          <path d="M0 191L106 242L268 138L320 177V400H0" fill="#546ba3" />
          <path d="M0 238Q40 194 160 240T320 211V400H0" fill="#242955" />
          <path d="M0 274Q115 316 320 244V400H0" fill="#101832" />
        </>
      );
    case "Confetti":
      return (
        <>
          {seq(70).map((i) => (
            <rect
              key={i}
              transform={`translate(${(i * 97) % 320} ${(i * 43) % 290}) rotate(${i * 31})`}
              width={i % 3 ? 6 : 13}
              height="14"
              rx={i % 3 ? 1 : 7}
              fill={colours[i % 5]}
            />
          ))}
        </>
      );
    case "Jasmine":
    case "Sakura":
      return (
        <>
          {[0, 1].map((side) => (
            <g key={side} transform={side ? "translate(320) scale(-1 1)" : ""}>
              <path
                d="M-10 329Q135 230 7 72"
                stroke={theme === "Jasmine" ? "#78be71" : "#431c42"}
                strokeWidth="6"
                fill="none"
              />
              {seq(11).map((i) => (
                <g
                  key={i}
                  transform={`translate(${11 + 53 * Math.sin(i * 0.315) + (i % 2) * 20} ${75 + i * 24}) rotate(${i * 47}) scale(${0.51 + (i % 3) * 0.23})`}
                >
                  <ellipse
                    cx="-24"
                    rx="23"
                    ry="8"
                    fill={theme === "Jasmine" ? "#75b655" : "#bb315c"}
                  />
                  <Flower
                    petals={theme === "Jasmine" ? 8 : 5}
                    colour={theme === "Jasmine" ? "#fff9dc" : "#ffb6d2"}
                  />
                </g>
              ))}
            </g>
          ))}
        </>
      );
    case "Skyline":
      return (
        <>
          {seq(15).map((i) => (
            <g key={i} transform={`translate(${i * 23} ${134 + ((i * 73) % 95)})`}>
              <rect width="24" height="160" fill={i % 2 ? "#15183a" : "#302959"} />
              <path
                d="M6 7v127M16 7v127"
                stroke={i % 2 ? gold : "#e784ae"}
                strokeWidth="5"
                strokeDasharray="5 8"
              />
            </g>
          ))}
          <rect y="285" width="320" height="115" fill="#141435" />
        </>
      );
    case "Peacock":
      return (
        <g transform="translate(160 268)">
          {seq(13).map((i) => (
            <g key={i} transform={`rotate(${i * 14 - 84})`}>
              <ellipse cy="-96" ry="66" rx="25" fill="#0d826f" stroke={gold} />
              <ellipse cy="-130" rx="17" ry="26" fill="#b4c846" />
              <ellipse cy="-128" rx="13" ry="19" fill="#24cecb" />
              <circle cy="-121" r="10" fill="#2b3281" />
            </g>
          ))}
        </g>
      );
    case "Snowfall":
      return (
        <>
          {seq(22).map((i) => (
            <g
              key={i}
              transform={`translate(${(i * 73) % 310} ${((i * 39) % 260) + 30}) scale(${0.38 + (i % 3) * 0.35})`}
              stroke="white"
              opacity=".78"
            >
              {seq(6).map((j) => (
                <path
                  key={j}
                  transform={`rotate(${j * 60})`}
                  d="M0 0V-17M-5 -14L0 -9L5 -14"
                  fill="none"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
          <path d="M0 251Q80 228 165 261T320 250V282H0" fill="#dbf8ff" />
        </>
      );
    case "Starlight":
      return (
        <>
          {[43, 88, 233, 274].map((x, i) => (
            <g key={x} transform={`translate(${x} ${[190, 122, 236, 150][i]})`}>
              <path d="M0 0V-250" stroke={gold} strokeDasharray="3 3" />
              <path
                d="M0 -32L9 -10L33 -8L15 7L20 30L0 17L-20 30L-15 7L-33 -8L-9 -10Z"
                fill={gold}
                stroke="white"
                strokeWidth="2"
              />
            </g>
          ))}
        </>
      );
    case "Kites":
      return (
        <>
          {[50, 258, 37].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} ${[144, 170, 235][i]}) rotate(${i === 1 ? 19 : -14})`}
            >
              <path d="M0 40q-30 35 0 62t0 55" fill="none" stroke="white" strokeWidth="2" />
              <path d="M0 -43L34 -5L0 41L-34 -5Z" fill={colours[i]} stroke="white" />
              <path d="M0 -43L34 -5H0V41L-34 -5H0Z" fill={colours[i + 2]} />
            </g>
          ))}
        </>
      );
    case "Hearts":
      return (
        <>
          {seq(19).map((i) => (
            <path
              key={i}
              transform={`translate(${((i * 97) % 300) + 10} ${((i * 41) % 260) + 20}) rotate(${i % 2 ? 22 : -18}) scale(${0.4 + (i % 3) * 0.4})`}
              d="M0 20C-54 -16 -12 -32 0 -12C12 -32 54 -16 0 20"
              fill={i % 2 ? "#ff829c" : "#ffcee0"}
              opacity=".7"
            />
          ))}
        </>
      );
    case "Disco":
      return (
        <>
          {seq(120).map((i) => (
            <rect
              key={i}
              x={(i % 12) * 27}
              y={Math.floor(i / 12) * 27 + 21}
              rx="4"
              width="24"
              height="24"
              fill={colours[(i * 7) % 5]}
              opacity={0.09 + ((i * 61) % 37) / 76}
            />
          ))}
          <path d="M0 108L320 262L0 167M320 165L0 267L320 109" fill="#fff" opacity=".2" />
        </>
      );
    case "Balloons":
      return (
        <>
          {[
            [26, 145],
            [79, 179],
            [272, 116],
            [298, 197],
            [238, 220],
          ].map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="M0 40q30 36 0 76t0 67" stroke="#fff" fill="none" />
              <ellipse rx="35" ry="46" fill={colours[i]} />
              <ellipse cx="-15" cy="-18" rx="7" ry="13" fill="white" opacity=".5" />
            </g>
          ))}
        </>
      );
  }
}
