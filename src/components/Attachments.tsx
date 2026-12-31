import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square, X, AudioLines } from "lucide-react";
import type { UseFormSetValue } from "react-hook-form";
import { wishInput, type WishInput } from "../api";
import css from "./Attachments.module.css";

function usePreview(file?: File) {
  const [url, set] = useState<string>();
  useEffect(() => {
    if (!file) {
      set(undefined);
      return;
    }
    const src = URL.createObjectURL(file);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return url;
}
interface Props {
  set: UseFormSetValue<WishInput>;
  photo?: File;
  voice?: WishInput["voice"];
  busy: boolean;
  lock: (b: boolean) => void;
}
export default function Attachments({ set, photo, voice, busy, lock }: Props) {
  const pic = useRef<HTMLInputElement>(null),
    audio = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  const [time, tick] = useState<number | null>(null);
  const [error, fail] = useState("");
  const image = usePreview(photo),
    clip = usePreview(voice?.file);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function attach(file: File, kind: "photo" | "voice") {
    lock(true);
    fail("");
    try {
      if (kind === "photo") {
        if (!wishInput.shape.photo.safeParse(file).success) throw Error();
        const bytes = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        if (
          !(file.type === "image/png"
            ? bytes.join() === "137,80,78,71"
            : bytes[0] === 255 && bytes[1] === 216)
        )
          throw Error();
        const url = URL.createObjectURL(file);
        try {
          const img = new Image();
          img.src = url;
          await img.decode();
        } finally {
          URL.revokeObjectURL(url);
        }
        if (alive.current) set("photo", file);
      } else {
        if (!file.type.startsWith("audio/")) throw Error();
        const ctx = new AudioContext();
        try {
          const { duration } = await ctx.decodeAudioData(await file.arrayBuffer());
          if (!duration || duration > 60) throw Error();
          if (alive.current) set("voice", { file, seconds: duration });
        } finally {
          void ctx.close();
        }
      }
    } catch {
      fail(
        kind === "photo"
          ? "Choose a readable JPG or PNG up to 5 MB."
          : "Choose a playable audio clip no longer than 60 seconds.",
      );
    } finally {
      lock(false);
    }
  }
  async function record() {
    lock(true);
    fail("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      const chunks: Blob[] = [];
      const start = performance.now();
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.start();
      tick(0);
      const timer = window.setInterval(
        () => tick(Math.floor((performance.now() - start) / 1000)),
        250,
      );
      const cutoff = window.setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 59800);
      rec.onerror = () => {
        chunks.length = 0;
        fail("Recording interrupted. Please try again.");
      };
      rec.onstop = () => {
        clearInterval(timer);
        clearTimeout(cutoff);
        rec.stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        if (!alive.current) return;
        tick(null);
        if (!chunks.length) {
          fail("No sound captured. Try again.");
          lock(false);
          return;
        }
        const type = rec.mimeType || chunks[0].type;
        const file = new File(
          chunks,
          `voice.${type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm"}`,
          { type },
        );
        void attach(file, "voice");
      };
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail("Microphone unavailable. Allow microphone access or attach a voice file.");
      lock(false);
    }
  }
  return (
    <div className={css.media}>
      <input
        ref={pic}
        hidden
        type="file"
        accept="image/jpeg,image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void attach(file, "photo");
          e.target.value = "";
        }}
      />
      <input
        ref={audio}
        hidden
        type="file"
        accept="audio/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void attach(file, "voice");
          e.target.value = "";
        }}
      />
      <div className={css.row}>
        <button type="button" disabled={busy} onClick={() => pic.current?.click()}>
          <ImagePlus />
          {photo ? "Replace photo" : "Add photo"}
        </button>
        {time !== null ? (
          <button
            type="button"
            onClick={() => {
              if (recorder.current?.state === "recording") recorder.current.stop();
            }}
          >
            <Square fill="currentColor" />
            Stop · {time}s
          </button>
        ) : (
          <button disabled={busy} type="button" onClick={record}>
            <Mic />
            Record voice
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => audio.current?.click()}>
          <AudioLines />
          Audio file
        </button>
      </div>
      <p>
        {busy && time === null
          ? "Preparing attachment…"
          : "JPG or PNG up to 5 MB · Voice up to 60s"}
      </p>
      {image && (
        <div className={css.row}>
          <img src={image} alt="Selected photo" />
          <button type="button" disabled={busy} onClick={() => set("photo", undefined)}>
            <X />
            Remove photo
          </button>
        </div>
      )}
      {clip && (
        <div className={css.row}>
          <audio aria-label="Voice preview" controls src={clip} />
          <button
            type="button"
            disabled={busy}
            aria-label="Remove voice"
            onClick={() => set("voice", undefined)}
          >
            <X />
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
