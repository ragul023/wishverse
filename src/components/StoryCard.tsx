import { useRef, useState } from "react";
import { Download } from "lucide-react";
import type { OpenWish } from "../api";
import { Lotus } from "./Lake";
import Greeting from "./Greeting";
import css from "./StoryCard.module.css";

export default function StoryCard({ wish }: { wish: OpenWish }) {
  const card = useRef<HTMLDivElement>(null),
    body = useRef<HTMLParagraphElement>(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState(false);
  async function download() {
    wait(true);
    fail(false);
    try {
      const { toPng } = await import("html-to-image");
      await document.fonts.ready;
      const node = card.current!,
        text = body.current!;
      // Fit the actual rendered handwriting, including long words and manual line breaks.
      for (let size = 34; size >= 7; size--) {
        text.style.fontSize = `${size}px`;
        if (text.scrollHeight <= text.clientHeight) break;
      }
      const link = document.createElement("a");
      link.href = await toPng(node, {
        pixelRatio: 3,
        width: 360,
        height: 640,
        preferredFontFormat: "woff2",
      });
      link.download = "WishVerse-2027.png";
      link.click();
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <button disabled={busy} className={css.save} onClick={download}>
        <Download />
        {busy ? "Preparing postcard…" : "Download story card"}
      </button>
      {error && <p role="alert">Couldn’t create the card. Try again.</p>}
      <div className={css.offscreen} aria-hidden="true">
        <div className={css.card} ref={card}>
          <div className={css.sheet}>
            <div className={css.head}>
              <span>
                WishVerse<small>NEW YEAR · 2027</small>
              </span>
              <div className={css.stamp}>
                <Lotus />
                INDIA
              </div>
            </div>
            {wish.card && (
              <div style={{ width: 154, margin: "10px auto 0", flexShrink: 0 }}>
                <Greeting art={wish.card} message="" />
              </div>
            )}
            <p className={css.note} ref={body}>
              {wish.message.replace(/\s+/g, " ").trim()}
            </p>
            <div className={css.signature}>{wish.name ? `— ${wish.name}` : "A New Year wish"}</div>
          </div>
          <div className={css.footer}>
            <Lotus /> Lantern Lake
          </div>
        </div>
      </div>
    </div>
  );
}
