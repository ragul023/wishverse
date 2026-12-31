import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Artwork } from "../api";
import Greeting from "./Greeting";
import css from "./Greeting.module.css";

// Keep whole graphemes together, including joined emoji and accented letters.
export function pages(text: string) {
  if (text.length <= 62 && !text.includes("\n") && text.replace(/[^a-z0-9 ,.]/g, "XX").length <= 72)
    return [];
  const pieces = Array.from(new Intl.Segmenter().segment(text), (p) => p.segment);
  const result: string[] = [];
  let page = "",
    line = 0,
    rows = 1;
  for (let i = 0; i < pieces.length; i++) {
    const char = pieces[i];
    const width = /^[\x20-\x7e]$/.test(char) ? 1 : 2;
    if (line + width > 22 || char === "\n") {
      line = 0;
      rows++;
    }
    if (rows > 9) {
      const space = page.lastIndexOf(" ");
      if (
        char !== "\n" &&
        space > 0 &&
        page.length - space < 18 &&
        !page.slice(space).includes("\n")
      ) {
        result.push(page.slice(0, space + 1));
        page = page.slice(space + 1);
        line = page.length;
      } else {
        result.push(page);
        page = "";
      }
      rows = 1;
    }
    page += char;
    if (char !== "\n") line += width;
  }
  if (page) result.push(page);
  return result;
}
export default function Book({
  art,
  message,
  name,
  children,
  print = false,
}: {
  art: Artwork;
  message: string;
  name?: string;
  children?: ReactNode;
  print?: boolean;
}) {
  const inside = pages(message);
  const [pos, set] = useState(0);
  const start = useRef(0);
  const [reverse, back] = useState<boolean>();
  const index = Math.min(pos, inside.length);
  const turn = (d: number) => {
    back(d < 0);
    set(Math.max(0, Math.min(inside.length, index + d)));
  };
  const cover = (
    <Greeting art={art} name={name} message={inside.length ? "A little note inside…" : message}>
      {children}
    </Greeting>
  );
  function leaf(text: string, i: number) {
    return (
      <div key={i} className={`${css.card} ${css[art.theme]}`}>
        <div className={css.leaf}>
          <p dir="auto">{text}</p>
          <small>
            {i + 1} / {inside.length}
          </small>
        </div>
      </div>
    );
  }
  if (print)
    return (
      <>
        {cover}
        {inside.map(leaf)}
      </>
    );
  if (!inside.length) return cover;
  return (
    <div
      className={css.book}
      tabIndex={0}
      onKeyDown={(e) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          turn(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div
        key={index}
        className={reverse === undefined ? undefined : reverse ? css.back : css.flip}
        onClick={(e) => {
          if (!children && (e.target as HTMLElement).closest("button") === null) {
            const box = e.currentTarget.getBoundingClientRect();
            turn(e.clientX - box.left < box.width * 0.33 && index > 0 ? -1 : 1);
          }
        }}
        style={{ cursor: children ? "auto" : "pointer" }}
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if ((e.target as Element).closest("[data-editing=true]")) return;
          const d = start.current - e.changedTouches[0].clientX;
          if (Math.abs(d) > 48) turn(Math.sign(d));
        }}
      >
        {index ? leaf(inside[index - 1], index - 1) : cover}
      </div>
      <nav>
        <button type="button" aria-label="Previous page" disabled={!index} onClick={() => turn(-1)}>
          <ChevronLeft size={18} />
        </button>
        <span aria-live="polite">
          {index ? `Page ${index} of ${inside.length}` : "Turn the page"}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={index === inside.length}
          onClick={() => turn(1)}
        >
          <ChevronRight size={18} />
        </button>
      </nav>
    </div>
  );
}
