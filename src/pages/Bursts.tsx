import css from "./InboxPage.module.css";
export function Fireworks() {
  const burst = (
    <g>
      {Array.from({ length: 34 }, (_, i) => (
        <path
          key={i}
          d={`M0 0V-${i % 2 ? 72 : 104}`}
          stroke="currentColor"
          strokeWidth={i % 2 ? 2 : 1.5}
          strokeLinecap="round"
          strokeDasharray="1 6"
          transform={`rotate(${(i * 360) / 34})`}
        />
      ))}
    </g>
  );
  return (
    <div className={css.fireworks} aria-hidden="true">
      {["#ffbd59", "#ff90ba", "#9adfff", "#ffe4a5"].map((color, i) => (
        <svg
          key={color}
          style={{
            left: [15, 81, 29, 93][i] + "%",
            top: [26, 33, 15, 17][i] + "%",
            color,
            animationDelay: `${-i * 1.3}s`,
          }}
          viewBox="-110 -110 220 220"
        >
          {burst}
        </svg>
      ))}
    </div>
  );
}
