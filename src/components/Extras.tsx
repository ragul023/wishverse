import { useState } from "react";
import { floats, stickers, type Artwork } from "../api";
import css from "./CardEditor.module.css";
export default function Extras({
  art,
  change,
  selected,
  pick,
}: {
  art: Artwork;
  change: (a: Artwork) => void;
  selected: number;
  pick: (n: number) => void;
}) {
  const items = art.decorations ?? [],
    item = items[selected];
  const [error, fail] = useState("");
  function patch(a: Partial<Artwork>) {
    change({ ...art, ...a });
  }
  function option(
    key: "float" | "seal" | "soundtrack" | "mood" | "effect",
    label: string,
    values: readonly string[],
  ) {
    return (
      <label>
        {label}
        <select
          value={
            art[key] ??
            (key === "float" && art.strokes.some((s) => !s.signature) ? "Drawing" : values[0])
          }
          onChange={(e) => patch({ [key]: e.target.value })}
        >
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  async function photo(file: File) {
    try {
      const image = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const ratio = Math.min(1, 420 / Math.max(image.width, image.height));
      canvas.width = image.width * ratio;
      canvas.height = image.height * ratio;
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      patch({
        avatar: null,
        photos: [...(art.photos ?? []), canvas.toDataURL("image/jpeg", 0.82)],
      });
      fail("");
    } catch {
      fail("Choose a different photo.");
    }
  }
  return (
    <div className={css.extras}>
      <div>
        {option("float", "On the river", floats)}
        {option("seal", "Wax seal", ["Ruby", "Gold", "Jade"])}
      </div>
      {art.float === "Drawing" && !art.strokes.some((s) => !s.signature) && (
        <p>Draw something or a lantern will float instead.</p>
      )}
      <details>
        <summary>Stickers & photos</summary>
        <p>Choose a sticker, then drag it on the cover.</p>
        <div>
          {stickers.map((kind) => (
            <button
              type="button"
              key={kind}
              disabled={items.length >= 16}
              onClick={() => {
                pick(items.length);
                patch({
                  decorations: [
                    ...items,
                    {
                      kind,
                      x: 18 + (items.length % 4) * 20,
                      y: 37 + (items.length % 3) * 12,
                      size: 14,
                      rotation: 0,
                    },
                  ],
                });
              }}
            >
              {kind}
            </button>
          ))}
        </div>
        {item && (
          <>
            <div>
              {(["size", "rotation", "x", "y"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="range"
                    min={k === "rotation" ? -180 : 5}
                    max={k === "size" ? 40 : k === "rotation" ? 180 : 95}
                    value={item[k]}
                    onChange={(e) =>
                      patch({
                        decorations: items.map((d, i) =>
                          i === selected ? { ...d, [k]: Number(e.target.value) } : d,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                patch({ decorations: items.filter((_, i) => i !== selected) });
                pick(0);
              }}
            >
              Remove selected sticker
            </button>
          </>
        )}
        <label>
          Photo collage · {art.photos?.length ?? 0}/3
          <input
            type="file"
            disabled={art.photos?.length === 3}
            accept="image/jpeg,image/png"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void photo(file);
              e.target.value = "";
            }}
          />
        </label>
        {error}
        <div>
          {art.photos?.map((_, i) => (
            <button
              type="button"
              key={i}
              onClick={() => patch({ photos: art.photos?.filter((_, j) => j !== i) })}
            >
              Remove photo {i + 1}
            </button>
          ))}
        </div>
      </details>
      <details>
        <summary>Expression, motion & music</summary>
        <div>
          {option("mood", "Expression", ["Happy", "Shy", "Laughing", "Surprised"])}
          {option("effect", "Animation", ["Still", "Starlight", "Petals"])}
          {option("soundtrack", "Card music", ["Silent", "Flute", "Bells"])}
        </div>
      </details>
      <details>
        <summary>Friendship award & memory game</summary>
        {(
          [
            ["award", "Award", "Best listener"],
            ["riddle", "Memory question", "Where did we first meet?"],
            ["answer", "Answer", "Marina Beach"],
          ] as const
        ).map(([key, label, hint], i) => (
          <label key={key}>
            {label}
            <input
              maxLength={[36, 120, 80][i]}
              placeholder={hint}
              value={art[key] ?? ""}
              onChange={(e) => patch({ [key]: e.target.value })}
            />
          </label>
        ))}
      </details>
    </div>
  );
}
