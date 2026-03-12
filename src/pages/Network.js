import { useContext, useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "./Network.css";

function Network() {
  const { user } = useContext(AuthContext);
  const authUser = user || JSON.parse(localStorage.getItem("authUser") || "null");
  const role = authUser?.role;

  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [graphLoading, setGraphLoading] = useState(true);
  const [graphError, setGraphError] = useState(null);
  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

  const loadPeople = async (opts = {}) => {
    const { q = search, role: rf = roleFilter } = opts;
    const params = new URLSearchParams();
    if (q) params.append("q", q);
    if (rf) params.append("role", rf);
    if (authUser?.email) params.append("currentEmail", authUser.email);

    const qs = params.toString();
    const url = `${API_BASE}/api/network/users${qs ? `?${qs}` : ""}`;

    try {
      setLoading(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load network");
      const data = await res.json();
      setPeople(data);
      setError(null);
    } catch (e) {
      console.error(e);
      setError("Unable to load network directory.");
    } finally {
      setLoading(false);
    }
  };

  const loadGraph = async (opts = {}) => {
    const { q = search, role: rf = roleFilter } = opts;
    const params = new URLSearchParams();
    if (q) params.append("q", q);
    if (rf) params.append("role", rf);
    params.append("limit", "120");
    const qs = params.toString();
    const url = `${API_BASE}/api/network/graph${qs ? `?${qs}` : ""}`;

    try {
      setGraphLoading(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load graph");
      const data = await res.json();
      setGraphData(data);
      setGraphError(null);
    } catch (e) {
      console.error(e);
      setGraphError("Unable to load network graph.");
    } finally {
      setGraphLoading(false);
    }
  };

  useEffect(() => {
    loadPeople();
    loadGraph();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (newRole) => {
    const value = newRole === roleFilter ? "" : newRole;
    setRoleFilter(value);
    loadPeople({ q: search, role: value });
    loadGraph({ q: search, role: value });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadPeople({ q: search, role: roleFilter });
    loadGraph({ q: search, role: roleFilter });
  };

  const handleConnect = async (targetId) => {
    if (!authUser?.email) {
      alert("Please log in to connect with others.");
      return;
    }
    if (authUser?.id && targetId === authUser.id) {
      alert("You cannot connect with yourself.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/network/connections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentEmail: authUser.email,
          targetId,
        }),
      });

      if (!res.ok) throw new Error("Failed to update connection");

      const result = await res.json();

      // Update connection status for this person locally
      setPeople((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                connection: {
                  status: result.status,
                  direction: result.direction || "outgoing",
                },
              }
            : p
        )
      );
    } catch (e) {
      console.error(e);
      alert("Unable to update connection. Please try again.");
    }
  };

  return (
    <div className="graph-page">
      <Navbar role={role} />

      <div className="dashboard">
        <div className="card-box network-card">
          <h2 className="network-title">Campus Network</h2>
          <p className="text-muted">
            Discover students, mentors, alumni and admins across your campus and connect with them.
          </p>

          <form className="network-filters" onSubmit={handleSearchSubmit}>
            <input
              className="network-search"
              placeholder="Search by name, email, or skill"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="network-role-pills">
              {["student", "mentor", "alumni", "admin"].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={
                    "network-role-pill" +
                    (roleFilter === r ? " network-role-pill-active" : "")
                  }
                  onClick={() => handleFilterChange(r)}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
            <button type="submit" className="network-search-btn">
              Search
            </button>
          </form>

          {loading && <p className="text-muted">Loading people…</p>}
          {error && <p className="text-error">{error}</p>}

          <div className="network-graph-panel">
            <div className="network-graph-header">
              <h3>Network Graph</h3>
              <p className="text-muted">
                Live snapshot of accepted connections between stakeholders.
              </p>
            </div>

            {graphLoading && <p className="text-muted">Loading graph…</p>}
            {graphError && <p className="text-error">{graphError}</p>}

            {!graphLoading && !graphError && graphData.nodes.length === 0 && (
              <p className="text-muted">No graph data yet.</p>
            )}

            {!graphLoading && !graphError && graphData.nodes.length > 0 && (
              <div className="network-graph-canvas">
                <NetworkGraph data={graphData} />
              </div>
            )}
          </div>

          {!loading && !error && (
            <div className="network-grid">
              {people.length === 0 && (
                <p className="text-muted">No people found. Try adjusting filters.</p>
              )}

              {people.map((p) => {
                const status = p.connection?.status || "none";
                const isSelf = authUser?.id && p.id === authUser.id;

                let connectLabel = "Connect";
                let connectDisabled = false;

                if (status === "connected") {
                  connectLabel = "Connected";
                  connectDisabled = true;
                } else if (status === "outgoing_pending") {
                  connectLabel = "Pending";
                  connectDisabled = true;
                } else if (status === "incoming_pending") {
                  connectLabel = "Accept";
                  connectDisabled = false;
                }

                return (
                  <div key={p.id} className="network-person-card">
                    <div className="network-person-header">
                      <div className="network-avatar">
                        {p.name ? p.name.charAt(0).toUpperCase() : "U"}
                      </div>
                      <div>
                        <div className="network-name">{p.name}</div>
                        <div className="network-meta">
                          {p.role && (
                            <span className="network-role-tag">{p.role}</span>
                          )}
                          {p.college && (
                            <span className="network-college">
                              {" "}
                              · {p.college}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {p.bio && <p className="network-bio">{p.bio}</p>}

                    {p.skills && p.skills.length > 0 && (
                      <div className="network-skills-row">
                        {p.skills.map((s) => (
                          <span key={s} className="network-skill-pill">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {p.latest_project_title && (
                      <div className="network-bio" style={{ marginBottom: 12 }}>
                        Latest {p.latest_project_type || "project"}: {p.latest_project_title}
                        {p.latest_project_file && (
                          <>
                            {" "}
                            <button
                              className="network-action-btn secondary"
                              style={{ marginLeft: 8 }}
                              onClick={() =>
                                window.open(
                                  `${API_BASE}/uploads/${encodeURIComponent(p.latest_project_file)}`,
                                  "_blank"
                                )
                              }
                            >
                              View
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    <div className="network-actions">
                      <Link to={`/profile/${p.id}`} className="network-action-btn">
                        View profile
                      </Link>
                      <Link to={`/student-records/${p.id}`} className="network-action-btn secondary">
                        📊 Student Records
                      </Link>
                      <button
                        type="button"
                        className="network-action-btn secondary"
                        disabled={connectDisabled || isSelf}
                        onClick={() => handleConnect(p.id)}
                      >
                        {isSelf ? "This is you" : connectLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NetworkGraph({ data }) {
  const width = 920;
  const height = 420;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - 40;
  const nodes = data.nodes || [];
  const links = data.links || [];

  const roleColors = {
    student: "#60a5fa",
    mentor: "#22c55e",
    alumni: "#f59e0b",
    admin: "#ef4444",
  };

  const positions = new Map();
  nodes.forEach((node, idx) => {
    const angle = (2 * Math.PI * idx) / nodes.length;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    positions.set(node.id, { x, y });
  });

  return (
    <svg
      className="network-graph-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Network graph visualization"
    >
      <g className="graph-links">
        {links.map((link, idx) => {
          const src = positions.get(link.source);
          const tgt = positions.get(link.target);
          if (!src || !tgt) return null;
          return (
            <line
              key={`l-${idx}`}
              x1={src.x}
              y1={src.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke="rgba(148, 163, 184, 0.4)"
              strokeWidth="1.2"
            />
          );
        })}
      </g>
      <g className="graph-nodes">
        {nodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const color = roleColors[node.role] || "#94a3b8";
          return (
            <g key={node.id}>
              <circle
                cx={pos.x}
                cy={pos.y}
                r={14}
                fill={color}
                stroke="#0f172a"
                strokeWidth="2"
              />
              <text x={pos.x} y={pos.y - 20} textAnchor="middle" className="graph-label">
                {node.name}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export default Network;

