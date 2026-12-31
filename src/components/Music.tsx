import { useEffect, useRef, useState } from "react";
import { Music2, VolumeX } from "lucide-react";
import css from "../app/Shell.module.css";

// A pentatonic melody with a soft tonic and fifth beneath each phrase.
const tune = [
  0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 12, 9, 7, 4, 2, 0, 7, 9, 12, 14, 12, 9, 7, 4, 2, 4, 7, 4, 2, 0, -3,
  0,
];
export default function Music() {
  const ctx = useRef<AudioContext | null>(null);
  const [playing, set] = useState(false),
    [error, fail] = useState(false);
  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );
  useEffect(() => {
    const audio = ctx.current;
    if (!audio || !playing) return;
    let step = 0;
    function note(semitones: number, volume: number, duration: number) {
      if (!audio) return;
      const oscillator = audio.createOscillator(),
        gain = audio.createGain(),
        now = audio.currentTime;
      oscillator.frequency.value = 261.63 * 2 ** (semitones / 12);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(now);
      oscillator.stop(now + duration);
    }
    function beat() {
      if (document.hidden) return;
      note(tune[step], 0.034, 2.8);
      if (step % 4 === 0) {
        note(-12, 0.029, 4);
        note(-5, 0.018, 4);
      }
      step = (step + 1) % tune.length;
    }
    beat();
    const timer = window.setInterval(beat, 750);
    return () => clearInterval(timer);
  }, [playing]);
  async function toggle() {
    try {
      if (playing) {
        await ctx.current?.close();
        ctx.current = null;
        set(false);
      } else {
        ctx.current ??= new AudioContext();
        await ctx.current.resume();
        set(true);
      }
    } catch {
      fail(true);
    }
  }
  const label = error ? "Music unavailable" : playing ? "Mute music" : "Play music";
  return (
    <button
      className={css.music}
      title={label}
      aria-label={label}
      aria-pressed={playing}
      disabled={error}
      onClick={toggle}
    >
      {playing ? <VolumeX size={18} /> : <Music2 size={18} />}
    </button>
  );
}
