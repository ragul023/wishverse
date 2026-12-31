import { useRef, useState } from "react";
import { Check, LayoutGrid, X } from "lucide-react";
import Greeting, { designs } from "./Greeting";
import type { Artwork } from "../api/types";
import css from "./StylePicker.module.css";

export default function StylePicker({
  art,
  choose,
  compact = false,
}: {
  art: Artwork;
  choose: (index: number) => void;
  compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, show] = useState(false);
  const current = designs.findIndex((d) => d.theme === art.theme);
  return (
    <>
      <button
        type="button"
        className={compact ? css.counter : css.trigger}
        aria-haspopup="dialog"
        aria-label={`Browse all ${designs.length} styles. Current style: ${art.theme}`}
        onClick={() => {
          show(true);
          dialog.current?.showModal();
        }}
      >
        <LayoutGrid size={16} />
        {compact ? (
          <span>
            {current + 1} / {designs.length}
          </span>
        ) : (
          <>
            {art.theme}
            <span>All {designs.length} styles</span>
          </>
        )}
      </button>
      <dialog
        className={css.gallery}
        aria-label="Choose a card style"
        ref={dialog}
        onClose={() => show(false)}
      >
        <header>
          <h2>Choose a style</h2>
          <button type="button" aria-label="Close styles" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </header>
        <div className={css.grid}>
          {visible &&
            designs.map((design, i) => (
              <button
                type="button"
                key={design.theme}
                aria-label={design.theme}
                aria-pressed={i === current}
                onClick={() => {
                  choose(i);
                  dialog.current?.close();
                }}
              >
                <Greeting
                  art={compact ? design : { ...design, avatar: art.avatar }}
                  message="A new year, a fresh start."
                  name="With love"
                />
                <span>
                  {i === current && <Check size={15} />}
                  {design.theme}
                </span>
              </button>
            ))}
        </div>
      </dialog>
    </>
  );
}
