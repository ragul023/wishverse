import { useEffect, useState } from "react";
import { api, type Profile } from "../api";

// Keep watching the owner's public count across routes. Guests watch the page they're on.
export default function useProfileUpdates(owner: string | undefined, page: Profile | undefined) {
  const username = owner ?? page?.username;
  const initial = page?.username === username ? page : undefined;
  const [latest, setLatest] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [arrivals, setArrivals] = useState(0);
  useEffect(() => {
    setLatest(initial);
    setFailed(false);
    setArrivals(0);
    if (!username) return;
    let active = true,
      pending = false,
      previous = initial?.count;
    async function refresh(handle: string) {
      if (pending) return;
      pending = true;
      try {
        const next = await api.profile(handle);
        if (!active) return;
        const delta = next.count - (previous ?? next.count);
        if (owner && delta > 0) setArrivals((n) => n + delta);
        previous = next.count;
        setLatest(next);
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      } finally {
        pending = false;
      }
    }
    if (!initial) void refresh(username);
    const timer = window.setInterval(() => refresh(username), 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [initial, owner, username]);
  return {
    livePage: page && page.username === latest?.username ? latest : page,
    failed,
    arrivals,
    dismiss: () => setArrivals(0),
  };
}
