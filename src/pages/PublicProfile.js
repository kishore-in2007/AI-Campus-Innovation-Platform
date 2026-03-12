import { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import "./Network.css";
import "./StudentRecords.css";

function PublicProfile() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const role = user?.role;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connectLoading, setConnectLoading] = useState(false);
  const [projects, setProjects] = useState([]);
  const [commentText, setCommentText] = useState({});

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/network/users/${id}?currentEmail=${user?.email || ''}`
        );
        if (!res.ok) throw new Error("Failed to load profile");
        const data = await res.json();
        setProfile(data);
        setError(null);
      } catch (e) {
        console.error(e);
        setError("Unable to load public profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [id, user?.email]);

  const loadProjects = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/student-records/projects?user_id=${id}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
      } catch {
        // ignore
      }
  };

  useEffect(() => {
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleConnect = async () => {
    console.log("=== CONNECT BUTTON CLICKED ===");
    console.log("User from context:", user);
    console.log("User email:", user?.email);
    console.log("Profile ID from URL:", id);
    
    if (!user?.email) {
      alert("Please log in to connect with others.");
      return;
    }

    setConnectLoading(true);
    try {
      console.log("Sending connection request:", {
        currentEmail: user.email,
        targetId: parseInt(id),
      });

      const res = await fetch("http://localhost:5000/api/network/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentEmail: user.email,
          targetId: parseInt(id),
        }),
      });

      console.log("Response status:", res.status);
      console.log("Response ok:", res.ok);

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Error response:", errorText);
        throw new Error(`Failed to update connection: ${res.status} ${errorText}`);
      }

      const result = await res.json();
      console.log("Connection result:", result);

      // Update connection status locally
      setProfile((prev) => ({
        ...prev,
        connection: {
          status: result.status,
          direction: result.direction || "outgoing",
        },
      }));
    } catch (e) {
      console.error("Connection error:", e);
      
      // Provide more specific error messages
      let errorMessage = "Unable to update connection. Please try again.";
      
      if (e.message.includes("Current user not found")) {
        errorMessage = "Your user account was not found in the database. Please log out and log back in with the correct email.";
      } else if (e.message.includes("Database error")) {
        errorMessage = "Database error occurred. Please try again in a moment.";
      } else if (e.message.includes("400")) {
        errorMessage = "Invalid request. Please refresh the page and try again.";
      } else if (e.message.includes("500")) {
        errorMessage = "Server error. Please try again later.";
      }
      
      alert(errorMessage);
    } finally {
      setConnectLoading(false);
    }
  };

  const handleLikeProject = async (projectId) => {
    if (!user?.email) {
      alert("Please log in to like projects.");
      return;
    }
    try {
      const res = await fetch(
        `http://localhost:5000/api/student-records/projects/${projectId}/like`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userEmail: user.email }),
        }
      );
      if (!res.ok) throw new Error("Failed to like");
      await res.json();
      loadProjects();
    } catch {
      alert("Unable to like project.");
    }
  };

  const handleComment = async (projectId) => {
    if (!user?.email) {
      alert("Please log in to comment.");
      return;
    }
    const text = (commentText[projectId] || "").trim();
    if (!text) return;
    try {
      const res = await fetch(
        `http://localhost:5000/api/student-records/projects/${projectId}/comment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userEmail: user.email, comment: text }),
        }
      );
      if (!res.ok) throw new Error("Failed to comment");
      setCommentText((prev) => ({ ...prev, [projectId]: "" }));
      loadProjects();
    } catch {
      alert("Unable to add comment.");
    }
  };

  return (
    <div className="graph-page">
      <Navbar role={role} />

      <div className="dashboard">
        <div className="card-box network-profile-card">
          {loading && <p className="text-muted">Loading profile…</p>}
          {error && <p className="text-error">{error}</p>}

          {!loading && !error && profile && (
            <>
              {/* Debug info - remove in production */}
              {process.env.NODE_ENV === 'development' && (
                <div style={{ background: '#f0f0f0', padding: '10px', marginBottom: '16px', fontSize: '12px' }}>
                  <strong>Debug Info:</strong><br/>
                  Logged in user: {user?.email || 'None'}<br/>
                  User role: {user?.role || 'None'}<br/>
                  Profile ID: {profile.id}<br/>
                  Profile email: {profile.email}
                </div>
              )}

              <h2 className="network-title">{profile.name}</h2>
              {profile.headline && (
                <p className="text-muted" style={{ marginTop: 6 }}>
                  {profile.headline}
                </p>
              )}

              {(profile.linkedin_url ||
                profile.instagram_url ||
                profile.facebook_url ||
                profile.phone) && (
                <div style={{ marginTop: 12 }}>
                  {profile.linkedin_url && (
                    <p className="text-muted">
                      LinkedIn:{" "}
                      <a href={profile.linkedin_url} target="_blank" rel="noreferrer">
                        {profile.linkedin_url}
                      </a>
                    </p>
                  )}
                  {profile.instagram_url && (
                    <p className="text-muted">
                      Instagram:{" "}
                      <a href={profile.instagram_url} target="_blank" rel="noreferrer">
                        {profile.instagram_url}
                      </a>
                    </p>
                  )}
                  {profile.facebook_url && (
                    <p className="text-muted">
                      Facebook:{" "}
                      <a href={profile.facebook_url} target="_blank" rel="noreferrer">
                        {profile.facebook_url}
                      </a>
                    </p>
                  )}
                  {profile.phone && (
                    <p className="text-muted">Mobile: {profile.phone}</p>
                  )}
                </div>
              )}
              <p className="network-meta">
                <span className="network-role-tag">{profile.role}</span>
                {profile.college && (
                  <span className="network-college"> · {profile.college}</span>
                )}
              </p>
              <p className="text-muted">{profile.email}</p>
              {profile.linkedin_url && (
                <button
                  type="button"
                  className="network-action-btn"
                  onClick={() => window.open(profile.linkedin_url, "_blank")}
                  style={{ marginTop: 12 }}
                >
                  View LinkedIn Profile
                </button>
              )}

              {profile.summary && (
                <>
                  <h3 style={{ marginTop: 16, marginBottom: 8 }}>LinkedIn Summary</h3>
                  <p className="text-muted">{profile.summary}</p>
                </>
              )}

              {profile.achievements && profile.achievements.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16, marginBottom: 8 }}>Achievements</h3>
                  <ul className="network-list">
                    {profile.achievements.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </>
              )}

              {profile.posts && profile.posts.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16, marginBottom: 8 }}>Posts</h3>
                  <ul className="network-list">
                    {profile.posts.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </>
              )}

              {projects.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16, marginBottom: 8 }}>Uploads</h3>
                  <div className="posters-grid">
                    {projects.map((p) => (
                      <div key={p.id} className="poster-card">
                        <div className="poster-header">
                          <h3 className="poster-title">{p.title}</h3>
                          <span className="poster-category">
                            {p.project_type || "project"}
                          </span>
                        </div>
                        {p.description && (
                          <p className="poster-description">{p.description}</p>
                        )}
                        <div className="poster-footer">
                          <div className="poster-stats">
                            <span className="poster-stat">
                              ❤️ {p.likes_count || 0} likes
                            </span>
                            <span className="poster-stat">
                              💬 {p.comments_count || 0} comments
                            </span>
                          </div>
                          {p.project_file && (
                            <button
                              className="poster-like-btn"
                              onClick={() =>
                                window.open(
                                  `http://localhost:5000/uploads/${encodeURIComponent(p.project_file)}`,
                                  "_blank"
                                )
                              }
                            >
                              📄 View / Download
                            </button>
                          )}
                          <button
                            className="poster-like-btn"
                            onClick={() => handleLikeProject(p.id)}
                          >
                            ❤️ Like
                          </button>
                        </div>
                        <div style={{ marginTop: 8 }}>
                          <input
                            type="text"
                            className="network-search"
                            placeholder="Add a comment"
                            value={commentText[p.id] || ""}
                            onChange={(e) =>
                              setCommentText((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            className="network-search-btn"
                            style={{ marginTop: 8 }}
                            onClick={() => handleComment(p.id)}
                          >
                            Comment
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {profile.bio && <p className="network-bio">{profile.bio}</p>}

              {profile.skills && profile.skills.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16, marginBottom: 8 }}>Skills</h3>
                  <div className="network-skills-row">
                    {profile.skills.map((s) => (
                      <span key={s} className="network-skill-pill">
                        {s}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {/* Connect button */}
              {user?.email && profile.email !== user.email && (
                <div style={{ marginTop: 24 }}>
                  {(() => {
                    const status = profile.connection?.status || "none";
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
                      <button
                        type="button"
                        className="network-action-btn secondary"
                        disabled={connectDisabled || connectLoading}
                        onClick={handleConnect}
                        style={{ width: "100%" }}
                      >
                        {connectLoading ? "Updating..." : connectLabel}
                      </button>
                    );
                  })()}
                </div>
              )}

              {/* View Student Records Button */}
              <div style={{ marginTop: 24 }}>
                <button
                  type="button"
                  className="network-action-btn"
                  onClick={() => window.open(`/student-records/${profile.id}`, '_blank')}
                  style={{ 
                    background: "#10b981",
                    color: "white",
                    width: "100%",
                    marginBottom: "8px"
                  }}
                >
                  📊 View Full Student Records
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default PublicProfile;
