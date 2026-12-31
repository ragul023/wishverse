import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import css from "./Admin.module.css";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password, totp: totp.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || "Sign-in failed.");
        return;
      }
      navigate("/admin", { replace: true });
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={css.loginWrap}>
      <title>Sign in</title>
      <section className={css.card}>
        <h1 className={css.heading}>Steward Sign In</h1>
        <p className={css.subheading}>
          Separate administrator authentication with password and authenticator code.
        </p>
        <form onSubmit={onSubmit} autoComplete="off">
          <div className={css.field}>
            <label htmlFor="admin-username">Username</label>
            <input
              id="admin-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          <div className={css.field}>
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className={css.field}>
            <label htmlFor="admin-totp">6-digit authenticator code</label>
            <input
              id="admin-totp"
              name="totp"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              placeholder="000000"
              value={totp}
              onChange={(e) => setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
            />
          </div>
          {error && (
            <p className={css.error} role="alert">
              {error}
            </p>
          )}
          <button className={css.primaryBtn} type="submit" disabled={busy}>
            {busy ? "Verifying…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
