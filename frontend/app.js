// FootballIQ — React App (no build step required)
const { useState, useEffect, useCallback } = React;
const { BarChart, Bar, LineChart, Line, ScatterChart, Scatter, PieChart, Pie, Cell,
        XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } = Recharts;

const API = "http://localhost:8000/api";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function riskColor(risk) {
  if (risk > 65) return "#ef4444";
  if (risk > 35) return "#f59e0b";
  return "#10b981";
}
function riskLabel(risk) {
  if (risk > 65) return "High";
  if (risk > 35) return "Medium";
  return "Low";
}
function riskClass(risk) {
  if (risk > 65) return "risk-high";
  if (risk > 35) return "risk-medium";
  return "risk-low";
}
function perfColor(score) {
  if (score >= 80) return "#6366f1";
  if (score >= 60) return "#10b981";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

// ─── Gauge Bar ────────────────────────────────────────────────────────────────

function GaugeBar({ value, color, max = 100 }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="gauge-wrap">
      <div className="gauge-bar-bg">
        <div className="gauge-bar" style={{ width: pct + "%", background: color }} />
      </div>
    </div>
  );
}

// ─── Login Page ───────────────────────────────────────────────────────────────

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/auth/login`, { username, password });
      onLogin(res.data.user);
    } catch {
      setError("Invalid credentials. Try admin/admin123");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-icon">⚽</div>
          <div>
            <h1>FootballIQ</h1>
            <span>AI Sports Analytics Platform</span>
          </div>
        </div>
        <form className="login-form" onSubmit={handleLogin}>
          <div>
            <label>Username</label>
            <input value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" required />
          </div>
          <div>
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          {error && <div className="login-error">{error}</div>}
          <button className="login-btn" disabled={loading}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
        <div className="login-hint">Demo: admin/admin123 · coach/coach123 · analyst/analyst123</div>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

const NAV = [
  { id: "dashboard", icon: "📊", label: "Dashboard" },
  { id: "players", icon: "👥", label: "Players" },
  { id: "squad", icon: "📋", label: "Squad Comparison" },
  { id: "predict", icon: "🤖", label: "AI Predictions" },
  { id: "analytics", icon: "📈", label: "Analytics" },
  { id: "models", icon: "🧠", label: "Model Info" },
];

function Sidebar({ active, onNav, user, onLogout }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">⚽</div>
        <h2>FootballIQ</h2>
      </div>
      <nav className="sidebar-nav">
        {NAV.map(n => (
          <div key={n.id} className={`nav-item ${active === n.id ? "active" : ""}`} onClick={() => onNav(n.id)}>
            <span className="nav-icon">{n.icon}</span>
            <span>{n.label}</span>
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user.username[0].toUpperCase()}</div>
          <div>
            <div className="user-name">{user.username}</div>
            <div className="user-role">{user.role}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={onLogout}>Sign Out</button>
      </div>
    </div>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────

function DashboardPage({ onSelectPlayer }) {
  const [summary, setSummary] = useState(null);
  const [players, setPlayers] = useState([]);
  const [filters, setFilters] = useState({ position: "", search: "", sort_by: "performance_score" });
  const [meta, setMeta] = useState({ positions: [], teams: [], nationalities: [] });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/dashboard/summary`).then(r => setSummary(r.data));
    axios.get(`${API}/meta/filters`).then(r => setMeta(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { page, page_size: 12, ...filters };
    axios.get(`${API}/players`, { params }).then(r => {
      setPlayers(r.data.players);
      setTotal(r.data.total);
      setLoading(false);
    });
  }, [filters, page]);

  const totalPages = Math.ceil(total / 12);

  const SUMMARY_ITEMS = summary ? [
    { icon: "👥", label: "Total Players", value: summary.total_players, color: "#6366f1", bg: "rgba(99,102,241,0.15)" },
    { icon: "⭐", label: "Avg Performance", value: summary.avg_performance_score, color: "#10b981", bg: "rgba(16,185,129,0.15)" },
    { icon: "🚨", label: "High Risk Players", value: summary.high_injury_risk_players, color: "#ef4444", bg: "rgba(239,68,68,0.15)" },
    { icon: "🥅", label: "Top Scorer", value: `${summary.top_scorer.name.split(" ")[0]} (${summary.top_scorer.goals}g)`, color: "#f59e0b", bg: "rgba(245,158,11,0.15)" },
    { icon: "💪", label: "Team Fitness", value: summary.avg_team_fitness + "%", color: "#8b5cf6", bg: "rgba(139,92,246,0.15)" },
    { icon: "✅", label: "Available Squad", value: summary.available_squad_percent + "%", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
  ] : [];

  return (
    <div>
      <div className="page-header">
        <h1>🇫🇷 France Squad Dashboard</h1>
        <p>AI-powered performance and injury intelligence for Les Bleus</p>
      </div>

      {!summary ? (
        <div className="loading"><div className="spinner" /> Loading summary…</div>
      ) : (
        <div className="summary-grid">
          {SUMMARY_ITEMS.map((s, i) => (
            <div key={i} className="summary-card">
              <div className="summary-icon" style={{ background: s.bg, color: s.color, fontSize: 22 }}>{s.icon}</div>
              <div className="summary-info">
                <div className="summary-value" style={{ color: s.color }}>{s.value}</div>
                <div className="summary-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="players-controls">
        <input placeholder="🔍 Search players…" value={filters.search} onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }} />
        <select value={filters.position} onChange={e => { setFilters(f => ({ ...f, position: e.target.value })); setPage(1); }}>
          <option value="">All Positions</option>
          {meta.positions.map(p => <option key={p}>{p}</option>)}
        </select>
        <select value={filters.sort_by} onChange={e => setFilters(f => ({ ...f, sort_by: e.target.value }))}>
          <option value="performance_score">Sort: Performance</option>
          <option value="injury_risk">Sort: Injury Risk</option>
          <option value="goals">Sort: Goals</option>
          <option value="assists">Sort: Assists</option>
          <option value="age">Sort: Age</option>
        </select>      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading players…</div>
      ) : (
        <>
          <div className="players-grid">
            {players.map(p => (
              <PlayerCard key={p.id} player={p} onClick={() => onSelectPlayer(p.id)} />
            ))}
          </div>
          <div className="pagination" style={{ marginTop: 24 }}>
            <button onClick={() => setPage(pg => Math.max(1, pg - 1))} disabled={page === 1}>←</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pg = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return pg <= totalPages ? (
                <button key={pg} className={page === pg ? "active" : ""} onClick={() => setPage(pg)}>{pg}</button>
              ) : null;
            })}
            <button onClick={() => setPage(pg => Math.min(totalPages, pg + 1))} disabled={page === totalPages}>→</button>
            <span>{total} players</span>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Player Card ──────────────────────────────────────────────────────────────

function PlayerCard({ player: p, onClick }) {
  return (
    <div className="player-card" onClick={onClick}>
      <div className="player-card-header">
        <img src={p.photo} alt={p.name} className="player-avatar" onError={e => { e.target.style.display = "none"; }} />
        <div>
          <div className="player-card-name">{p.name}</div>
          <div className="player-card-meta">{p.club || p.team}</div>
          <div style={{ marginTop: 4 }}>
            <span className="position-badge">{p.position}</span>
            <span style={{ fontSize: 12, color: "#64748b" }}>🇫🇷 {p.age}y</span>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", marginBottom: 4 }}>
          <span>Performance</span><span style={{ color: perfColor(p.performance_score), fontWeight: 700 }}>{p.performance_score}</span>
        </div>
        <GaugeBar value={p.performance_score} color={perfColor(p.performance_score)} />
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", marginBottom: 4 }}>
          <span>Injury Risk</span>
          <span className={`risk-badge ${riskClass(p.injury_risk)}`}>{riskLabel(p.injury_risk)} {p.injury_risk}</span>
        </div>
        <GaugeBar value={p.injury_risk} color={riskColor(p.injury_risk)} />
      </div>

      <div className="player-card-metrics">
        <div className="metric-item">
          <div className="metric-label">Goals</div>
          <div className="metric-value">{p.goals}</div>
        </div>
        <div className="metric-item">
          <div className="metric-label">Assists</div>
          <div className="metric-value">{p.assists}</div>
        </div>
        <div className="metric-item">
          <div className="metric-label">Pass Acc.</div>
          <div className="metric-value">{p.pass_accuracy}%</div>
        </div>
        <div className="metric-item">
          <div className="metric-label">Sprint km/h</div>
          <div className="metric-value">{p.sprint_speed}</div>
        </div>
      </div>
    </div>
  );
}

// ─── Player Detail Modal ──────────────────────────────────────────────────────

function PlayerModal({ playerId, onClose }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    if (!playerId) return;
    axios.get(`${API}/players/${playerId}`).then(r => setData(r.data));
  }, [playerId]);

  if (!playerId) return null;

  const p = data?.player;
  const matches = data?.match_history || [];
  const injuries = data?.injury_history || [];

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          {p ? (
            <div className="modal-player-info">
              <img src={p.photo} alt={p.name} className="modal-avatar" onError={e => e.target.style.display = "none"} />
              <div>
                <div className="modal-name">{p.name}</div>
                <div className="modal-meta">
                  <span className="position-badge">{p.position}</span>
                  🇫🇷 France · {p.club || p.team} · Age {p.age}
                </div>
              </div>
            </div>
          ) : <div className="loading"><div className="spinner" /></div>}
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="modal-tabs">
            {["overview", "form", "injuries", "ai"].map(t => (
              <button key={t} className={`modal-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
                {t === "overview" ? "Overview" : t === "form" ? "Recent Form" : t === "injuries" ? "Injury History" : "AI Insight"}
              </button>
            ))}
          </div>

          {!p ? (
            <div className="loading"><div className="spinner" /> Loading…</div>
          ) : tab === "overview" ? (
            <div className="detail-grid">
              <div className="detail-card">
                <h3>Physical Metrics</h3>
                {[
                  ["Sprint Speed", `${p.sprint_speed} km/h`],
                  ["Pass Accuracy", `${p.pass_accuracy}%`],
                  ["Distance / Game", `${p.distance_per_game} km`],
                  ["Fatigue Level", `${p.fatigue_level}%`],
                  ["Minutes (Season)", p.minutes_played_season],
                  ["Training Load", `${p.weekly_training_load} sessions/wk`],
                ].map(([l, v]) => (
                  <div key={l} className="detail-stat"><span>{l}</span><span className="detail-stat-val">{v}</span></div>
                ))}
              </div>
              <div className="detail-card">
                <h3>Season Stats</h3>
                {[
                  ["Goals", p.goals],
                  ["Assists", p.assists],
                  ["Club", p.club || p.team],
                  ["Games Last 30d", p.games_in_last_30_days],
                  ["Injury History", `${p.injury_history_count} injuries`],
                  ["Days Since Injury", p.days_since_last_injury === 999 ? "N/A" : p.days_since_last_injury],
                  ["Contract Ends", p.contract_end],
                ].map(([l, v]) => (
                  <div key={l} className="detail-stat"><span>{l}</span><span className="detail-stat-val">{v}</span></div>
                ))}
              </div>
              <div className="detail-card" style={{ gridColumn: "1 / -1" }}>
                <h3>Performance & Risk</h3>
                <div style={{ display: "flex", gap: 32, alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 13 }}>Performance Score</span>
                      <strong style={{ color: perfColor(p.performance_score) }}>{p.performance_score}</strong>
                    </div>
                    <GaugeBar value={p.performance_score} color={perfColor(p.performance_score)} />
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 13 }}>Injury Risk</span>
                      <strong style={{ color: riskColor(p.injury_risk) }}>{p.injury_risk}%</strong>
                    </div>
                    <GaugeBar value={p.injury_risk} color={riskColor(p.injury_risk)} />
                  </div>
                </div>
              </div>
            </div>
          ) : tab === "form" ? (
            <div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={[...matches].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e3349" />
                  <XAxis dataKey="match_date" tick={{ fontSize: 10, fill: "#64748b" }} />
                  <YAxis domain={[4, 10]} tick={{ fontSize: 10, fill: "#64748b" }} />
                  <Tooltip contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }} />
                  <Legend />
                  <Line type="monotone" dataKey="rating" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Match Rating" />
                </LineChart>
              </ResponsiveContainer>
              <div className="table-wrap" style={{ marginTop: 16 }}>
                <table>
                  <thead><tr><th>Date</th><th>Goals</th><th>Assists</th><th>Distance</th><th>Rating</th><th>Minutes</th></tr></thead>
                  <tbody>
                    {matches.map(m => (
                      <tr key={m.id}>
                        <td>{m.match_date}</td><td>{m.goals}</td><td>{m.assists}</td>
                        <td>{m.distance} km</td>
                        <td><span style={{ color: m.rating >= 7 ? "#10b981" : m.rating >= 6 ? "#f59e0b" : "#ef4444", fontWeight: 700 }}>{m.rating}</span></td>
                        <td>{m.minutes_played}'</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "injuries" ? (
            injuries.length === 0 ? (
              <div style={{ textAlign: "center", padding: 48, color: "#64748b" }}>
                <div style={{ fontSize: 40 }}>🟢</div>
                <div style={{ marginTop: 12 }}>No injury history recorded</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Type</th><th>Start</th><th>End</th><th>Days Missed</th></tr></thead>
                  <tbody>
                    {injuries.map(inj => (
                      <tr key={inj.id}>
                        <td>{inj.injury_type}</td><td>{inj.start_date}</td><td>{inj.end_date}</td>
                        <td><span style={{ color: inj.days_missed > 30 ? "#ef4444" : "#f59e0b", fontWeight: 700 }}>{inj.days_missed} days</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div>
              <div className={`rec-card rec-${data.recommendation_level}`}>
                <span style={{ fontSize: 24 }}>{data.recommendation_level === "green" ? "✅" : data.recommendation_level === "yellow" ? "⚠️" : "🚨"}</span>
                <span>{data.ai_recommendation}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 20 }}>
                <div className="detail-card">
                  <h3>Injury Risk Factors</h3>
                  {[
                    ["Fatigue Level", p.fatigue_level, 100, riskColor(p.fatigue_level)],
                    ["Injury History", p.injury_history_count * 12.5, 100, "#f59e0b"],
                    ["Match Load (30d)", p.games_in_last_30_days * 8, 100, "#6366f1"],
                    ["Weekly Training", p.weekly_training_load * 11, 100, "#8b5cf6"],
                  ].map(([l, v, max, c]) => (
                    <div key={l} style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                        <span>{l}</span><span style={{ color: c, fontWeight: 700 }}>{Math.min(100, Math.round(v))}%</span>
                      </div>
                      <GaugeBar value={Math.min(100, v)} color={c} max={max} />
                    </div>
                  ))}
                </div>
                <div className="detail-card">
                  <h3>Condition Table</h3>
                  {[
                    ["Risk > 65", "Rest Recommended", p.injury_risk > 65],
                    ["Risk 35–64", "Monitor Workload", p.injury_risk >= 35 && p.injury_risk <= 65],
                    ["Risk < 35", "Fit To Play", p.injury_risk < 35],
                    ["Fatigue > 75", "Recovery Session", p.fatigue_level > 75],
                  ].map(([cond, rec, active]) => (
                    <div key={cond} className="detail-stat" style={{ opacity: active ? 1 : 0.4 }}>
                      <span>{cond}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: active ? "#10b981" : "#64748b" }}>
                        {active ? "✓ " : ""}{rec}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Squad Comparison Page ────────────────────────────────────────────────────

function SquadPage() {
  const [players, setPlayers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("performance_score");
  const [sortOrder, setSortOrder] = useState("desc");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axios.get(`${API}/squad/comparison`, { params: { page, page_size: 20, search, sort_by: sortBy, sort_order: sortOrder } })
      .then(r => { setPlayers(r.data.players); setTotal(r.data.total); setLoading(false); });
  }, [page, search, sortBy, sortOrder]);

  function toggleSort(col) {
    if (sortBy === col) setSortOrder(o => o === "desc" ? "asc" : "desc");
    else { setSortBy(col); setSortOrder("desc"); }
  }

  function exportCSV() {
    const cols = ["name", "position", "age", "club", "goals", "assists", "pass_accuracy", "sprint_speed", "distance_per_game", "fatigue_level", "performance_score", "injury_risk"];
    const rows = players.map(p => cols.map(c => p[c]).join(","));
    const csv = [cols.join(","), ...rows].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = "squad_comparison.csv";
    a.click();
  }

  const totalPages = Math.ceil(total / 20);
  const COLS = [
    { key: "name", label: "Player" },
    { key: "position", label: "Pos" },
    { key: "age", label: "Age" },
    { key: "club", label: "Club" },
    { key: "goals", label: "Goals" },
    { key: "assists", label: "Ast" },
    { key: "pass_accuracy", label: "Pass%" },
    { key: "sprint_speed", label: "Sprint" },
    { key: "distance_per_game", label: "Dist/G" },
    { key: "fatigue_level", label: "Fatigue" },
    { key: "performance_score", label: "Perf." },
    { key: "injury_risk", label: "Risk" },
  ];

  return (
    <div>
      <div className="page-header">
        <h1>🇫🇷 Squad Comparison</h1>
        <p>Compare all France squad members side by side</p>
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <input placeholder="🔍 Search player…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ flex: 1 }} />
        <button onClick={exportCSV} style={{ background: "rgba(99,102,241,0.15)", color: "#6366f1", border: "1px solid rgba(99,102,241,0.3)" }}>
          ⬇ Export CSV
        </button>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading…</div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {COLS.map(c => (
                    <th key={c.key} onClick={() => toggleSort(c.key)}>
                      {c.label} {sortBy === c.key ? (sortOrder === "desc" ? "↓" : "↑") : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {players.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td><span className="position-badge">{p.position}</span></td>
                    <td>{p.age}</td>
                    <td style={{ fontSize: 12, color: "#94a3b8" }}>{p.club || p.team}</td>
                    <td>{p.goals}</td>
                    <td>{p.assists}</td>
                    <td>{p.pass_accuracy}%</td>
                    <td>{p.sprint_speed}</td>
                    <td>{p.distance_per_game}</td>
                    <td>
                      <span style={{ color: p.fatigue_level > 70 ? "#ef4444" : p.fatigue_level > 50 ? "#f59e0b" : "#10b981", fontWeight: 700 }}>
                        {p.fatigue_level}%
                      </span>
                    </td>
                    <td><span style={{ color: perfColor(p.performance_score), fontWeight: 700 }}>{p.performance_score}</span></td>
                    <td>
                      <span className={`risk-badge ${riskClass(p.injury_risk)}`}>
                        {riskLabel(p.injury_risk) === "High" ? "🔴" : riskLabel(p.injury_risk) === "Medium" ? "🟡" : "🟢"} {p.injury_risk}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <button onClick={() => setPage(pg => Math.max(1, pg - 1))} disabled={page === 1}>← Prev</button>
            <span>Page {page} of {totalPages} · {total} players</span>
            <button onClick={() => setPage(pg => Math.min(totalPages, pg + 1))} disabled={page === totalPages}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── AI Prediction Page ───────────────────────────────────────────────────────

function PredictPage() {
  const [perfInput, setPerfInput] = useState({
    goals_per_game: 0.5, assists_per_game: 0.3, pass_accuracy: 82,
    sprint_speed: 30, distance_per_game: 10.0, fatigue_level: 40,
    position: "CM", age: 25, minutes_played_season: 2000, weekly_training_load: 5,
  });
  const [injInput, setInjInput] = useState({
    age: 25, injury_history_count: 1, fatigue_level: 45, weekly_training_load: 5,
    minutes_played_season: 2000, games_in_last_30_days: 5, days_since_last_injury: 90, position: "CM",
  });
  const [perfResult, setPerfResult] = useState(null);
  const [injResult, setInjResult] = useState(null);
  const [perfLoading, setPerfLoading] = useState(false);
  const [injLoading, setInjLoading] = useState(false);

  async function predictPerf(e) {
    e.preventDefault();
    setPerfLoading(true);
    try {
      const r = await axios.post(`${API}/predict/performance`, perfInput);
      setPerfResult(r.data);
    } catch { alert("Backend not running. Start the FastAPI server first."); }
    finally { setPerfLoading(false); }
  }

  async function predictInj(e) {
    e.preventDefault();
    setInjLoading(true);
    try {
      const r = await axios.post(`${API}/predict/injury`, injInput);
      setInjResult(r.data);
    } catch { alert("Backend not running. Start the FastAPI server first."); }
    finally { setInjLoading(false); }
  }

  const POSITIONS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST", "CF"];

  return (
    <div>
      <div className="page-header">
        <h1>AI Prediction Center</h1>
        <p>Predict player performance score and injury risk using trained ML models</p>
      </div>

      <div className="predict-grid">
        {/* Performance Form */}
        <div className="predict-form">
          <h2>⚡ Performance Prediction</h2>
          <form onSubmit={predictPerf}>
            <div className="form-grid">
              {[
                ["goals_per_game", "Goals/Game", 0, 2, 0.1],
                ["assists_per_game", "Assists/Game", 0, 2, 0.1],
                ["pass_accuracy", "Pass Accuracy %", 50, 100, 1],
                ["sprint_speed", "Sprint Speed km/h", 15, 42, 0.5],
                ["distance_per_game", "Distance/Game km", 4, 14, 0.1],
                ["fatigue_level", "Fatigue Level %", 0, 100, 1],
                ["age", "Age", 16, 42, 1],
                ["minutes_played_season", "Minutes (Season)", 0, 3800, 50],
                ["weekly_training_load", "Training Load", 1, 10, 0.5],
              ].map(([key, label, min, max, step]) => (
                <div key={key} className="form-field">
                  <label>{label}</label>
                  <input type="number" min={min} max={max} step={step}
                    value={perfInput[key]}
                    onChange={e => setPerfInput(f => ({ ...f, [key]: parseFloat(e.target.value) || 0 }))} />
                </div>
              ))}
              <div className="form-field">
                <label>Position</label>
                <select value={perfInput.position} onChange={e => setPerfInput(f => ({ ...f, position: e.target.value }))}>
                  {POSITIONS.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <button className="predict-btn" disabled={perfLoading}>
              {perfLoading ? "Predicting…" : "🎯 Predict Performance"}
            </button>
          </form>
        </div>

        {/* Performance Result */}
        <div className="predict-result">
          <h2>📊 Performance Result</h2>
          {!perfResult ? (
            <div className="placeholder-result">
              <div className="icon">⚡</div>
              <div>Fill in the form and click Predict</div>
            </div>
          ) : (
            <>
              <div className="result-score">
                <div className="score-value">{perfResult.performance_score}</div>
                <div className="score-label">Performance Score / 100</div>
              </div>
              <div className="confidence-bar">
                <label>Confidence: {perfResult.confidence}%</label>
                <GaugeBar value={perfResult.confidence} color="#6366f1" />
              </div>
              <div style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 16, fontSize: 14 }}>
                💡 {perfResult.recommendation}
              </div>
              <div className="shap-factors">
                <h3>Feature Importance</h3>
                {perfResult.shap_factors.map(f => (
                  <div key={f.feature} className="shap-item">
                    <div className="shap-header"><span>{f.feature}</span><span style={{ color: "#6366f1" }}>{f.impact}%</span></div>
                    <GaugeBar value={f.impact} color="#6366f1" max={40} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Injury Form */}
        <div className="predict-form">
          <h2>🏥 Injury Risk Prediction</h2>
          <form onSubmit={predictInj}>
            <div className="form-grid">
              {[
                ["age", "Age", 16, 42, 1],
                ["injury_history_count", "Past Injuries", 0, 15, 1],
                ["fatigue_level", "Fatigue Level %", 0, 100, 1],
                ["weekly_training_load", "Training Load", 1, 10, 0.5],
                ["minutes_played_season", "Minutes (Season)", 0, 3800, 50],
                ["games_in_last_30_days", "Games Last 30d", 0, 15, 1],
                ["days_since_last_injury", "Days Since Injury", 0, 999, 1],
              ].map(([key, label, min, max, step]) => (
                <div key={key} className="form-field">
                  <label>{label}</label>
                  <input type="number" min={min} max={max} step={step}
                    value={injInput[key]}
                    onChange={e => setInjInput(f => ({ ...f, [key]: parseFloat(e.target.value) || 0 }))} />
                </div>
              ))}
              <div className="form-field">
                <label>Position</label>
                <select value={injInput.position} onChange={e => setInjInput(f => ({ ...f, position: e.target.value }))}>
                  {POSITIONS.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <button className="predict-btn" style={{ background: "linear-gradient(135deg, #ef4444, #f59e0b)" }} disabled={injLoading}>
              {injLoading ? "Predicting…" : "🏥 Predict Injury Risk"}
            </button>
          </form>
        </div>

        {/* Injury Result */}
        <div className="predict-result">
          <h2>🏥 Injury Risk Result</h2>
          {!injResult ? (
            <div className="placeholder-result">
              <div className="icon">🏥</div>
              <div>Fill in the form and click Predict</div>
            </div>
          ) : (
            <>
              <div className="result-score">
                <div className="score-value" style={{ background: `linear-gradient(135deg, ${riskColor(injResult.injury_risk)}, #f59e0b)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {injResult.injury_risk}%
                </div>
                <div className="score-label">
                  Injury Risk Score —&nbsp;
                  <span className={`risk-badge ${riskClass(injResult.injury_risk)}`}>{riskLabel(injResult.injury_risk)} Risk</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
                {Object.entries(injResult.probabilities).map(([k, v]) => (
                  <div key={k} style={{ flex: 1, background: "var(--bg3)", borderRadius: 8, padding: "10px", textAlign: "center" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: k === "high" ? "#ef4444" : k === "medium" ? "#f59e0b" : "#10b981" }}>{v}%</div>
                    <div style={{ fontSize: 11, color: "#64748b", textTransform: "capitalize" }}>{k}</div>
                  </div>
                ))}
              </div>
              <div className="confidence-bar">
                <label>Confidence: {injResult.confidence}%</label>
                <GaugeBar value={injResult.confidence} color={riskColor(injResult.injury_risk)} />
              </div>
              <div style={{ background: `rgba(${injResult.injury_risk > 65 ? "239,68,68" : injResult.injury_risk > 35 ? "245,158,11" : "16,185,129"},0.1)`, border: `1px solid rgba(${injResult.injury_risk > 65 ? "239,68,68" : injResult.injury_risk > 35 ? "245,158,11" : "16,185,129"},0.2)`, borderRadius: 8, padding: "12px 16px", marginBottom: 16, fontSize: 14 }}>
                {injResult.injury_risk > 65 ? "🚨" : injResult.injury_risk > 35 ? "⚠️" : "✅"} {injResult.recommendation}
              </div>
              <div className="shap-factors">
                <h3>Risk Contributors</h3>
                {injResult.shap_factors.map(f => (
                  <div key={f.feature} className="shap-item">
                    <div className="shap-header"><span>{f.feature}</span><span style={{ color: riskColor(injResult.injury_risk) }}>+{f.impact}%</span></div>
                    <GaugeBar value={f.impact} color={riskColor(injResult.injury_risk)} max={40} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Analytics Page ───────────────────────────────────────────────────────────

function AnalyticsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios.get(`${API}/analytics/overview`).then(r => setData(r.data));
  }, []);

  if (!data) return <div className="loading"><div className="spinner" /> Loading analytics…</div>;

  const PIE_COLORS = ["#10b981", "#f59e0b", "#ef4444"];

  return (
    <div>
      <div className="page-header">
        <h1>Analytics & Insights</h1>
        <p>Team-wide trends, distributions, and correlations</p>
      </div>

      <div className="analytics-grid">
        <div className="chart-card">
          <h3>Position-wise Average Performance</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.position_performance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3349" />
              <XAxis dataKey="position" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }} />
              <Bar dataKey="avg_performance" fill="#6366f1" radius={[4, 4, 0, 0]} name="Avg Performance" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Injury Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.injury_distribution} dataKey="count" nameKey="level" cx="50%" cy="50%" outerRadius={80} label={({ level, count }) => `${level}: ${count}`} labelLine={false}>
                {data.injury_distribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Age Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.age_distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3349" />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Players" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Team Fitness (Top 8)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.team_fitness} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3349" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748b" }} />
              <YAxis type="category" dataKey="team" tick={{ fontSize: 10, fill: "#64748b" }} width={110} />
              <Tooltip contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }} />
              <Bar dataKey="avg_fitness" fill="#10b981" radius={[0, 4, 4, 0]} name="Avg Fitness" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card" style={{ gridColumn: "1 / -1" }}>
          <h3>Fatigue ↔ Injury Risk Correlation (Sample 100 Players)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3349" />
              <XAxis dataKey="fatigue" name="Fatigue" tick={{ fontSize: 11, fill: "#64748b" }} label={{ value: "Fatigue %", position: "insideBottom", offset: -5, fill: "#64748b", fontSize: 12 }} />
              <YAxis dataKey="injury_risk" name="Injury Risk" tick={{ fontSize: 11, fill: "#64748b" }} label={{ value: "Injury Risk %", angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 12 }} />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#1a1d27", border: "1px solid #2e3349", borderRadius: 8 }}
                formatter={(val, name) => [val, name === "fatigue" ? "Fatigue %" : "Injury Risk %"]} />
              <Scatter data={data.correlation_data} fill="#6366f1" opacity={0.6} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─── Model Info Page ──────────────────────────────────────────────────────────

function ModelsPage() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    axios.get(`${API}/models/info`).then(r => setInfo(r.data));
  }, []);

  if (!info) return <div className="loading"><div className="spinner" /> Loading model info…</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Model Information</h1>
        <p>ML model metrics, algorithms, and feature importance</p>
      </div>
      <div className="model-grid">
        {/* Performance Model */}
        <div className="model-card">
          <h2>⚡ Performance Model</h2>
          <div className="algo-badge">{info.performance_model.algorithm}</div>
          <div className="metric-grid">
            <div className="metric-box">
              <div className="val" style={{ color: "#6366f1" }}>{info.performance_model.metrics.r2}</div>
              <div className="lbl">R² Score</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#10b981" }}>{info.performance_model.metrics.mae}</div>
              <div className="lbl">MAE</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#f59e0b" }}>{info.performance_model.metrics.rmse}</div>
              <div className="lbl">RMSE</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#8b5cf6" }}>{info.performance_model.feature_importance.length}</div>
              <div className="lbl">Features</div>
            </div>
          </div>
          <h3 style={{ fontSize: 13, color: "#64748b", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Feature Importance</h3>
          {info.performance_model.feature_importance.map(f => (
            <div key={f.feature} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span>{f.feature}</span><span style={{ color: "#6366f1", fontWeight: 700 }}>{f.importance}%</span>
              </div>
              <GaugeBar value={f.importance} color="#6366f1" max={40} />
            </div>
          ))}
        </div>

        {/* Injury Model */}
        <div className="model-card">
          <h2>🏥 Injury Model</h2>
          <div className="algo-badge">{info.injury_model.algorithm}</div>
          <div className="metric-grid">
            <div className="metric-box">
              <div className="val" style={{ color: "#10b981" }}>{info.injury_model.metrics.accuracy}</div>
              <div className="lbl">Accuracy</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#6366f1" }}>{info.injury_model.metrics.precision}</div>
              <div className="lbl">Precision</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#f59e0b" }}>{info.injury_model.metrics.recall}</div>
              <div className="lbl">Recall</div>
            </div>
            <div className="metric-box">
              <div className="val" style={{ color: "#8b5cf6" }}>{info.injury_model.metrics.f1}</div>
              <div className="lbl">F1 Score</div>
            </div>
          </div>
          <div className="metric-box" style={{ marginBottom: 16, textAlign: "center" }}>
            <div className="val" style={{ color: "#ef4444" }}>{info.injury_model.metrics.roc_auc}</div>
            <div className="lbl">ROC-AUC</div>
          </div>
          <h3 style={{ fontSize: 13, color: "#64748b", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Feature Importance</h3>
          {info.injury_model.feature_importance.map(f => (
            <div key={f.feature} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span>{f.feature}</span><span style={{ color: "#ef4444", fontWeight: 700 }}>{f.importance}%</span>
              </div>
              <GaugeBar value={f.importance} color="#ef4444" max={40} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 12, padding: "20px 24px", marginTop: 24 }}>
        <h3 style={{ marginBottom: 12 }}>🔬 ML Pipeline Summary</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, fontSize: 13, color: "#94a3b8" }}>
          {[
            ["Data Source", "500 synthetic players with realistic distributions"],
            ["Train/Test Split", "80% training / 20% testing"],
            ["Preprocessing", "StandardScaler normalization + Label Encoding"],
            ["Performance Target", "Continuous score (0–100 regression)"],
            ["Injury Target", "3-class (low / medium / high classification)"],
            ["Validation", "Stratified split for classification model"],
          ].map(([k, v]) => (
            <div key={k} style={{ background: "var(--bg3)", borderRadius: 8, padding: "12px 14px" }}>
              <div style={{ color: "#6366f1", fontWeight: 600, fontSize: 12, marginBottom: 4 }}>{k}</div>
              <div>{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("fiq_user")); } catch { return null; }
  });
  const [page, setPage] = useState("dashboard");
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  function handleLogin(u) {
    sessionStorage.setItem("fiq_user", JSON.stringify(u));
    setUser(u);
  }
  function handleLogout() {
    sessionStorage.removeItem("fiq_user");
    setUser(null);
  }

  if (!user) return <LoginPage onLogin={handleLogin} />;

  return (
    <div className="app-layout">
      <Sidebar active={page} onNav={setPage} user={user} onLogout={handleLogout} />
      <main className="main-content">
        {page === "dashboard" && <DashboardPage onSelectPlayer={id => setSelectedPlayer(id)} />}
        {page === "players" && <DashboardPage onSelectPlayer={id => setSelectedPlayer(id)} />}
        {page === "squad" && <SquadPage />}
        {page === "predict" && <PredictPage />}
        {page === "analytics" && <AnalyticsPage />}
        {page === "models" && <ModelsPage />}
      </main>
      <PlayerModal playerId={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
