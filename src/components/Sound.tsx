import { useRef, useState, useEffect } from "react";
export default function Sound({ track }: { track: string }) {
  const [active, toggle] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const [error, fail] = useState(false);
  useEffect(() => {
    if (!active) return;
    const ctx = audio.current!;
    function note(hz: number, length: number, volume: number) {
      const osc = ctx.createOscillator(),
        g = ctx.createGain(),
        now = ctx.currentTime;
      osc.frequency.value = hz;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(volume, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + length);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(now + length);
    }
    const river = track === "River";
    if (river) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
        data = buffer.getChannelData(0);
      for (let i = 1; i < data.length; i++)
        data[i] = data[i - 1] * 0.965 + (Math.random() - 0.5) * 0.013;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      noise.connect(ctx.destination);
      noise.start();
    }
    let i = 0;
    function beat() {
      if (document.hidden) return;
      const f = [392, 440, 523, 659, 587, 523, 440, 392][i % 8];
      if (track === "Bells" || (river && i % 8 === 0)) {
        note(f, 3, 0.045);
        note(f * 2.01, 2, 0.013);
      } else {
        note(f, 1.5, 0.035);
        note(f * 2, 0.7, 0.003);
      }
      if (river && i % 3 === 0) note(3670, 0.2, 0.004);
      i++;
    }
    beat();
    const timer = setInterval(beat, river ? 1100 : 780);
    return () => {
      clearInterval(timer);
      void ctx.close();
    };
  }, [active, track]);
  return (
    <button
      type="button"
      disabled={error}
      onClick={() => {
        try {
          if (!active) audio.current = new AudioContext();
          toggle(!active);
        } catch {
          fail(true);
        }
      }}
    >
      {error ? "Audio unavailable" : `${active ? "Mute" : "Play"} ${track.toLowerCase()}`}
    </button>
  );
}
