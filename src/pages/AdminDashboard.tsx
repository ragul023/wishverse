import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import css from "./Admin.module.css";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

interface AdminStats {
  users: number;
  suspended: number;
  wishes: number;
  opened: number;
  reports: number;
  openReports: number;
}
interface AdminUser {
  id: number;
  name: string;
  username: string;
  createdAt: string;
  revealAt: string;
  isPrivate: boolean;
  suspended: boolean;
  wishCount: number;
}
interface AdminWish {
  id: string;
  recipientUsername: string;
  senderName: string;
  createdAt: string;
  floatType: string;
  opened: boolean;
  reported: boolean;
}
interface AdminReport {
  id: number;
  wishId: string;
  reason: string;
  attachedPlaintext: string | null;
  status: string;
  createdAt: string;
  recipientUsername: string;
  senderName: string;
}
interface AuditEntry {
  id: number;
  adminUsername: string | null;
  action: string;
  target: string | null;
  ip: string | null;
  createdAt: string;
}

type Tab = "users" | "wishes" | "reports" | "audit";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [csrfToken, setCsrfToken] = useState("");
  const [adminName, setAdminName] = useState("");
  const [tab, setTab] = useState<Tab>("users");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [wishes, setWishes] = useState<AdminWish[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const meRes = await fetch(`${API_BASE}/admin/me`, { credentials: "include" });
      if (meRes.status === 401 || meRes.status === 403) {
        navigate("/admin/login", { replace: true });
        return;
      }
      if (!meRes.ok) throw new Error("Failed to verify session");
      const me = await meRes.json();
      setAdminName(me.username);
      setCsrfToken(me.csrfToken);

      const [statsRes, usersRes, wishesRes, reportsRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/admin/stats`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/users`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/wishes`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/reports`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/audit`, { credentials: "include" }),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (wishesRes.ok) setWishes(await wishesRes.json());
      if (reportsRes.ok) setReports(await reportsRes.json());
      if (auditRes.ok) setAudit(await auditRes.json());
    } catch {
      setError("Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function adminAction(path: string, method = "POST", body?: unknown) {
    setError("");
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      setError(errBody.error || "Action failed.");
      return;
    }
    await loadAll();
  }

  async function logout() {
    await fetch(`${API_BASE}/admin/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": csrfToken },
    });
    navigate("/", { replace: true });
  }

  function formatDate(iso: string) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
  }

  if (loading) {
    return (
      <main className={css.page}>
        <div className={css.shell}>Loading…</div>
      </main>
    );
  }

  return (
    <main className={css.page}>
      <title>Administration</title>
      <div className={css.shell}>
        <header className={css.topbar}>
          <div>
            <h1 className={css.heading}>WishVerse Steward Console</h1>
            <p className={css.subheading} style={{ marginBottom: 0 }}>
              Signed in as <strong>{adminName}</strong>
            </p>
          </div>
          <div className={css.actionsCell}>
            <button className={css.ghostBtn} onClick={() => void loadAll()}>
              Refresh
            </button>
            <button className={css.dangerBtn} onClick={() => void logout()}>
              Log out
            </button>
          </div>
        </header>

        <div className={css.notice}>
          End-to-end encryption is active. Message bodies, drawings, photos, voice notes, riddles
          and replies are never decrypted by the server and are not visible here. Only report
          copies explicitly attached by a recipient appear under Reports.
        </div>

        {error && (
          <p className={css.error} role="alert">
            {error}
          </p>
        )}

        {stats && (
          <section className={css.stats} aria-label="Statistics">
            <div className={css.statCard}>
              <div className={css.statLabel}>Users</div>
              <div className={css.statValue}>{stats.users}</div>
            </div>
            <div className={css.statCard}>
              <div className={css.statLabel}>Suspended</div>
              <div className={css.statValue}>{stats.suspended}</div>
            </div>
            <div className={css.statCard}>
              <div className={css.statLabel}>Wishes</div>
              <div className={css.statValue}>{stats.wishes}</div>
            </div>
            <div className={css.statCard}>
              <div className={css.statLabel}>Opened</div>
              <div className={css.statValue}>{stats.opened}</div>
            </div>
            <div className={css.statCard}>
              <div className={css.statLabel}>Open Reports</div>
              <div className={css.statValue}>{stats.openReports}</div>
            </div>
          </section>
        )}

        <nav className={css.tabs} aria-label="Admin sections">
          {(["users", "wishes", "reports", "audit"] as Tab[]).map((t) => (
            <button
              key={t}
              className={tab === t ? css.tabActive : css.tab}
              onClick={() => setTab(t)}
            >
              {t === "users"
                ? `Users (${users.length})`
                : t === "wishes"
                  ? `Wishes (${wishes.length})`
                  : t === "reports"
                    ? `Reports (${reports.length})`
                    : `Audit log (${audit.length})`}
            </button>
          ))}
        </nav>

        {tab === "users" && (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Signed up</th>
                  <th>Wishes</th>
                  <th>Reveal date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>@{u.username}</td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>{u.wishCount}</td>
                    <td>{formatDate(u.revealAt)}</td>
                    <td>
                      {u.suspended ? (
                        <span className={`${css.badge} ${css.badgeDanger}`}>Suspended</span>
                      ) : u.isPrivate ? (
                        <span className={`${css.badge} ${css.badgeMuted}`}>Private</span>
                      ) : (
                        <span className={css.badge}>Active</span>
                      )}
                    </td>
                    <td>
                      {u.suspended ? (
                        <button
                          className={css.ghostBtn}
                          onClick={() => void adminAction(`/admin/users/${u.id}/restore`)}
                        >
                          Restore
                        </button>
                      ) : (
                        <button
                          className={css.dangerBtn}
                          onClick={() => void adminAction(`/admin/users/${u.id}/suspend`)}
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7}>No users yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "wishes" && (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Sender name</th>
                  <th>Date</th>
                  <th>Float</th>
                  <th>Opened</th>
                  <th>Reported</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {wishes.map((w) => (
                  <tr key={w.id}>
                    <td>@{w.recipientUsername}</td>
                    <td>{w.senderName}</td>
                    <td>{formatDate(w.createdAt)}</td>
                    <td>{w.floatType}</td>
                    <td>{w.opened ? "Yes" : "No"}</td>
                    <td>
                      {w.reported ? (
                        <span className={`${css.badge} ${css.badgeDanger}`}>Reported</span>
                      ) : (
                        "No"
                      )}
                    </td>
                    <td>
                      <button
                        className={css.dangerBtn}
                        onClick={() => {
                          if (window.confirm("Delete this wish and its encrypted files?")) {
                            void adminAction(`/admin/wishes/${w.id}`, "DELETE");
                          }
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {wishes.length === 0 && (
                  <tr>
                    <td colSpan={7}>No wishes yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "reports" && (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Sender</th>
                  <th>Reason</th>
                  <th>Attached copy</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td>@{r.recipientUsername}</td>
                    <td>{r.senderName}</td>
                    <td>{r.reason}</td>
                    <td>
                      {r.attachedPlaintext ? (
                        <div className={css.plaintextBox}>{r.attachedPlaintext}</div>
                      ) : (
                        <span className={css.badgeMuted}>Not shared</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`${css.badge} ${
                          r.status === "open" ? css.badgeDanger : css.badgeMuted
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className={css.actionsCell}>
                      {r.status === "open" && (
                        <>
                          <button
                            className={css.ghostBtn}
                            onClick={() =>
                              void adminAction(`/admin/reports/${r.id}/resolve`, "POST", {
                                status: "resolved",
                              })
                            }
                          >
                            Resolve
                          </button>
                          <button
                            className={css.ghostBtn}
                            onClick={() =>
                              void adminAction(`/admin/reports/${r.id}/resolve`, "POST", {
                                status: "dismissed",
                              })
                            }
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={6}>No reports.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "audit" && (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDate(a.createdAt)}</td>
                    <td>{a.adminUsername ?? "—"}</td>
                    <td>{a.action}</td>
                    <td>{a.target ?? "—"}</td>
                    <td>{a.ip ?? "—"}</td>
                  </tr>
                ))}
                {audit.length === 0 && (
                  <tr>
                    <td colSpan={5}>No audit entries yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
