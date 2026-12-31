import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Undo2, Redo2, Trash2, Check, PenLine, Download, Send } from "lucide-react";
import StylePicker from "./StylePicker";
import { avatars, type Artwork } from "../api/types";
import Greeting from "./Book";
import Extras from "./Extras";
import { brushes } from "../api";
import { Buddy, Ink, designs } from "./Greeting";
import css from "./CardEditor.module.css";

export default function CardEditor({
  art,
  change,
  message,
  name,
  standalone = false,
  onSend,
}: {
  art: Artwork;
  change: (art: Artwork) => void;
  message: string;
  name: string;
  standalone?: boolean;
  onSend?: () => void;
}) {
  type Stroke = Artwork["strokes"][number];
  const [ink, pick] = useState("#fff4cc"),
    [size, resize] = useState(4);
  const [drawing, draw] = useState(false);
  const [activeStroke, setActiveStroke] = useState<Stroke | null>(null);
  const [brush, pen] = useState<(typeof brushes)[number]>("Pen"),
    [signature, sign] = useState(false),
    [selected, pickSticker] = useState(0);
  const [redo, setRedo] = useState<Artwork["strokes"]>([]);
  const [status, say] = useState("");
  const pointer = useRef<number | null>(null),
    card = useRef<HTMLDivElement>(null),
    bounds = useRef<DOMRect | null>(null),
    activePoints = useRef<string[]>([]),
    activePointsLength = useRef(0),
    liveStroke = useRef<SVGPolylineElement | null>(null),
    frame = useRef<number | null>(null);
  const attachLiveStroke = useCallback((element: SVGPolylineElement | null) => {
    liveStroke.current = element;
    if (element) element.setAttribute("points", activePoints.current.join(" "));
  }, []);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );
  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = bounds.current ?? event.currentTarget.getBoundingClientRect();
    return `${Math.round(Math.max(0, Math.min(320, ((event.clientX - rect.left) * 320) / rect.width)))},${Math.round(Math.max(0, Math.min(400, ((event.clientY - rect.top) * 400) / rect.height)))}`;
  }
  function start(event: PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    if (art.strokes.length >= 300) {
      say("Stroke limit reached. Undo a line to continue.");
      return;
    }
    bounds.current = event.currentTarget.getBoundingClientRect();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setRedo([]);
    say("");
    const first = point(event);
    activePoints.current = [first, first];
    activePointsLength.current = first.length * 2 + 1;
    setActiveStroke({ points: `${first} ${first}`, colour: ink, width: size, brush, signature });
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId || !activeStroke) return;
    const next = point(event);
    if (
      activePoints.current.at(-1) === next ||
      activePointsLength.current + next.length + 1 > 50000
    )
      return;
    activePoints.current.push(next);
    activePointsLength.current += next.length + 1;
    if (frame.current === null) {
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        liveStroke.current?.setAttribute("points", activePoints.current.join(" "));
      });
    }
  }
  function finish(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    bounds.current = null;
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    if (activeStroke) {
      change({
        ...art,
        strokes: [...art.strokes, { ...activeStroke, points: activePoints.current.join(" ") }],
      });
    }
    activePoints.current = [];
    activePointsLength.current = 0;
    setActiveStroke(null);
  }
  async function download() {
    say("Preparing…");
    try {
      const { toPng } = await import("html-to-image");
      await document.fonts.ready;
      const node = card.current!;
      const link = document.createElement("a");
      link.href = await toPng(node, { pixelRatio: 3, preferredFontFormat: "woff2" });
      link.download = "New-Year-2027.png";
      link.click();
      say("");
    } catch {
      say("Could not save your card. Please try again.");
    }
  }
  return (
    <div className={`${css.editor} ${standalone ? css.full : ""}`}>
      <div className={css.view}>
        <Greeting art={art} message={message} name={name}>
          <svg
            className={css.pad}
            data-editing={drawing}
            style={{
              touchAction: drawing ? "none" : "auto",
              cursor: drawing ? "crosshair" : "default",
            }}
            viewBox="0 0 320 400"
            role="img"
            aria-label="Card preview and freehand drawing surface"
            onPointerDown={drawing ? start : undefined}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          >
            <Ink
              strokes={art.strokes}
              activeStroke={activeStroke ?? undefined}
              activeStrokeRef={attachLiveStroke}
            />
            {!drawing &&
              art.decorations?.map((d, i) => (
                <circle
                  key={i}
                  cx={d.x * 3.2}
                  cy={d.y * 4}
                  r={d.size * 1.6}
                  fill="transparent"
                  stroke={selected === i ? "#fff8" : "none"}
                  strokeDasharray="2 3"
                  style={{ cursor: "move", touchAction: "none" }}
                  data-editing="true"
                  onPointerDown={(e) => {
                    pickSticker(i);
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                    const pct = (n: number) => Math.min(95, Math.max(5, n * 100));
                    change({
                      ...art,
                      decorations: art.decorations!.map((a, j) =>
                        i === j
                          ? {
                              ...a,
                              x: pct((e.clientX - box.left) / box.width),
                              y: pct((e.clientY - box.top) / box.height),
                            }
                          : a,
                      ),
                    });
                  }}
                />
              ))}
          </svg>
        </Greeting>
      </div>
      <div className={css.options}>
        <div>
          <strong>Card style</strong>
          <StylePicker art={art} choose={(i) => change({ ...art, theme: designs[i].theme })} />
        </div>
        <div>
          <strong>Avatar</strong>
          <div className={css.row}>
            {avatars.map((animal) => (
              <button
                className={css.animal}
                type="button"
                key={animal}
                title={animal}
                aria-label={animal}
                aria-pressed={art.avatar === animal}
                onClick={() => change({ ...art, avatar: animal })}
              >
                <Buddy animal={animal} />
              </button>
            ))}
            <button
              type="button"
              aria-pressed={!art.avatar}
              onClick={() => change({ ...art, avatar: null })}
            >
              None
            </button>
          </div>
        </div>
        <button
          type="button"
          className={css.draw}
          aria-pressed={drawing}
          onClick={() => {
            if (!drawing && !art.strokes.length) change({ ...art, avatar: null });
            draw(!drawing);
          }}
        >
          <PenLine size={17} />
          {drawing ? "Done drawing" : "Draw your own"}
        </button>
        {drawing && (
          <div>
            <div className={css.row}>
              <select
                aria-label="Brush"
                value={brush}
                onChange={(e) => pen(e.target.value as typeof brush)}
              >
                {brushes.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <button type="button" aria-pressed={signature} onClick={() => sign(!signature)}>
                Signature
              </button>
            </div>
            {signature && <p>Signature strokes stay on the card only.</p>}
            <p>Draw on the card with your finger, mouse or pen.</p>
            <div className={css.row}>
              {Object.entries({
                Cream: "#fff4cc",
                Gold: "#ffb238",
                Pink: "#ff678a",
                Mint: "#68ffce",
                Blue: "#87bbff",
                Ink: "#1a1433",
              }).map(([label, c]) => (
                <button
                  type="button"
                  key={c}
                  className={css.paint}
                  aria-label={label}
                  aria-pressed={ink === c}
                  style={{ background: c }}
                  onClick={() => pick(c)}
                >
                  {ink === c && <Check size={15} color={c === "#1a1433" ? "white" : "#13122d"} />}
                </button>
              ))}
            </div>
            <div className={css.row}>
              <input
                type="range"
                min="1"
                max="16"
                value={size}
                aria-label="Brush size"
                onChange={(e) => resize(+e.target.value)}
              />
              <button
                type="button"
                aria-label="Undo stroke"
                disabled={!art.strokes.length}
                onClick={() => {
                  setRedo([...redo, art.strokes.at(-1)!]);
                  change({ ...art, strokes: art.strokes.slice(0, -1) });
                }}
              >
                <Undo2 size={16} />
              </button>
              <button
                type="button"
                aria-label="Redo stroke"
                disabled={!redo.length}
                onClick={() => {
                  change({ ...art, strokes: [...art.strokes, redo.at(-1)!] });
                  setRedo(redo.slice(0, -1));
                }}
              >
                <Redo2 size={16} />
              </button>
              <button
                type="button"
                aria-label="Clear drawing"
                onClick={() => {
                  change({ ...art, strokes: [] });
                  setRedo([]);
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        )}
        <Extras art={art} change={change} selected={selected} pick={pickSticker} />
        {onSend && (
          <button type="button" className={css.download} onClick={onSend}>
            <Send size={18} />
            Send a card
          </button>
        )}
        <>
          <button
            className={css.save}
            disabled={status === "Preparing…"}
            type="button"
            onClick={download}
          >
            <Download size={18} />
            Save to device
          </button>
          <div className={css.hidden} aria-hidden="true">
            <div ref={card} style={{ width: 360 }}>
              <Greeting print art={art} message={message} name={name} />
            </div>
          </div>
        </>
        {status && <p role="status">{status}</p>}
      </div>
    </div>
  );
}
