import { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import "./StudentRecords.css";

function StudentRecords() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const role = user?.role;

  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("posters");
  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

  useEffect(() => {
    const loadStudentRecords = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/student-records/student/${id}/records`
        );
        if (!res.ok) throw new Error("Failed to load student records");
        const data = await res.json();
        setStudentData(data);
        setError(null);
      } catch (e) {
        console.error(e);
        setError("Unable to load student records.");
      } finally {
        setLoading(false);
      }
    };

    loadStudentRecords();
  }, [id, API_BASE]);

  const handleLikePoster = async (posterId) => {
    if (!user?.email) {
      alert("Please log in to like posters.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/student-records/posters/${posterId}/like`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail: user.email,
          }),
        }
      );

      if (!res.ok) throw new Error("Failed to update like");

      const result = await res.json();
      
      // Update the like status locally
      setStudentData((prev) => ({
        ...prev,
        posters: prev.posters.map((poster) =>
          poster.id === posterId
            ? { ...poster, likes_count: poster.likes_count + (result.liked ? 1 : -1) }
            : poster
        ),
      }));

      alert(result.message);
    } catch (e) {
      console.error(e);
      alert("Unable to update like. Please try again.");
    }
  };

  const handleShareAchievement = async (achievementId, platform) => {
    if (!user?.email) {
      alert("Please log in to share achievements.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/student-records/achievements/${achievementId}/share`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail: user.email,
            platform,
          }),
        }
      );
      if (!res.ok) throw new Error("Failed to share");
      const data = await res.json();

      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(data.share_text).catch(() => {});
      }

      window.open(data.share_url, "_blank");
      alert(
        `Mock share prepared for ${platform}. Share text copied to clipboard.`
      );
    } catch (e) {
      console.error(e);
      alert("Unable to share right now.");
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      academic: "#2563eb",
      research: "#7c3aed",
      project: "#059669",
      competition: "#dc2626",
      workshop: "#7c2d12",
      other: "#6b7280",
    };
    return colors[category] || "#6b7280";
  };

  const getLevelColor = (level) => {
    const colors = {
      bronze: "#cd7f32",
      silver: "#6b7280",
      gold: "#f59e0b",
      platinum: "#8b5cf6",
    };
    return colors[level] || "#6b7280";
  };

  const getAchievementTypeColor = (type) => {
    const colors = {
      academic: "#2563eb",
      competition: "#dc2626",
      research: "#7c3aed",
      leadership: "#059669",
      technical: "#7c2d12",
      extracurricular: "#a855f7",
      other: "#6b7280",
    };
    return colors[type] || "#6b7280";
  };

  if (loading) {
    return (
      <div className="graph-page">
        <Navbar role={role} />
        <div className="dashboard">
          <div className="card-box">
            <p className="text-muted">Loading student records…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="graph-page">
        <Navbar role={role} />
        <div className="dashboard">
          <div className="card-box">
            <p className="text-error">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!studentData) {
    return (
      <div className="graph-page">
        <Navbar role={role} />
        <div className="dashboard">
          <div className="card-box">
            <p className="text-muted">Student not found.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="graph-page">
      <Navbar role={role} />
      
      <div className="dashboard">
        {/* Student Info Header */}
        <div className="card-box" style={{ marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div style={{ 
              width: "80px", 
              height: "80px", 
              borderRadius: "50%", 
              backgroundColor: "#e5e7eb", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: "bold",
              color: "#6b7280"
            }}>
              {studentData.student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ margin: "0", color: "#1f2937" }}>
                {studentData.student.name}
              </h2>
              <p style={{ margin: "4px 0", color: "#6b7280" }}>
                {studentData.student.email}
              </p>
              <p style={{ margin: "4px 0", color: "#6b7280" }}>
                {studentData.student.college}
              </p>
              <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                <span className="network-role-tag">
                  {studentData.student.role}
                </span>
                <span style={{ 
                  padding: "4px 12px", 
                  borderRadius: "20px", 
                  fontSize: "12px",
                  backgroundColor: "#f3f4f6",
                  color: "#374151"
                }}>
                  {studentData.total_posters} Posters
                </span>
                <span style={{ 
                  padding: "4px 12px", 
                  borderRadius: "20px", 
                  fontSize: "12px",
                  backgroundColor: "#fef3c7",
                  color: "#92400e"
                }}>
                  {studentData.total_achievements} Achievements
                </span>
                <span style={{ 
                  padding: "4px 12px", 
                  borderRadius: "20px", 
                  fontSize: "12px",
                  backgroundColor: "#dbeafe",
                  color: "#1e40af"
                }}>
                  {studentData.total_points} Points
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="card-box">
          <div style={{ display: "flex", borderBottom: "1px solid #e5e7eb", marginBottom: "20px" }}>
            <button
              className={`tab-button ${activeTab === "posters" ? "active" : ""}`}
              onClick={() => setActiveTab("posters")}
              style={{ 
                padding: "12px 24px",
                border: "none",
                background: activeTab === "posters" ? "#3b82f6" : "transparent",
                color: activeTab === "posters" ? "white" : "#6b7280",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500"
              }}
            >
              Posters ({studentData.total_posters || 0})
            </button>
            <button
              className={`tab-button ${activeTab === "projects" ? "active" : ""}`}
              onClick={() => setActiveTab("projects")}
              style={{ 
                padding: "12px 24px",
                border: "none",
                background: activeTab === "projects" ? "#3b82f6" : "transparent",
                color: activeTab === "projects" ? "white" : "#6b7280",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500"
              }}
            >
              Projects ({studentData.projects ? studentData.projects.length : 0})
            </button>
            <button
              className={`tab-button ${activeTab === "achievements" ? "active" : ""}`}
              onClick={() => setActiveTab("achievements")}
              style={{ 
                padding: "12px 24px",
                border: "none",
                background: activeTab === "achievements" ? "#3b82f6" : "transparent",
                color: activeTab === "achievements" ? "white" : "#6b7280",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500"
              }}
            >
              Achievements ({studentData.total_achievements || 0})
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === "posters" && (
            <div className="posters-grid">
              {studentData.posters.length === 0 ? (
                <p className="text-muted">No posters published yet.</p>
              ) : (
                studentData.posters.map((poster) => (
                  <div key={poster.id} className="poster-card">
                    <div className="poster-header">
                      <h3 className="poster-title">{poster.title}</h3>
                      <span 
                        className="poster-category"
                        style={{ backgroundColor: getCategoryColor(poster.category) }}
                      >
                        {poster.category}
                      </span>
                    </div>
                    
                    {poster.description && (
                      <p className="poster-description">{poster.description}</p>
                    )}
                    
                    {poster.tags && (
                      <div className="poster-tags">
                        {poster.tags.split(",").map((tag, index) => (
                          <span key={index} className="poster-tag">
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    <div className="poster-footer">
                      <div className="poster-stats">
                        <span className="poster-stat">
                          ❤️ {poster.likes_count || 0} likes
                        </span>
                        <span className="poster-stat">
                          👁️ {poster.views_count || 0} views
                        </span>
                      </div>
                      <button
                        className="poster-like-btn"
                        onClick={() => handleLikePoster(poster.id)}
                        style={{ 
                          background: user?.email ? "#3b82f6" : "#9ca3af",
                          cursor: user?.email ? "pointer" : "not-allowed"
                        }}
                      >
                        {user?.email ? "❤️ Like" : "🔒 Login to Like"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "projects" && (
            <div className="posters-grid">
              {studentData.projects && studentData.projects.length === 0 ? (
                <p className="text-muted">No projects uploaded yet.</p>
              ) : (
                studentData.projects.map((project) => (
                  <div key={project.id} className="poster-card">
                    <div className="poster-header">
                      <h3 className="poster-title">{project.title}</h3>
                      <span 
                        className="poster-category"
                        style={{ backgroundColor: "#059669" }}
                      >
                        🚀 Project
                      </span>
                    </div>
                    
                    {project.description && (
                      <p className="poster-description">{project.description}</p>
                    )}
                    
                    {project.tech_stack && (
                      <div className="poster-tags">
                        {project.tech_stack.split(",").map((tech, index) => (
                          <span key={index} className="poster-tag">
                            {tech.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    <div className="poster-footer">
                      <div className="poster-stats">
                        <span className="poster-stat">
                          📁 {project.file_size || 'Unknown'} size
                        </span>
                        <span className="poster-stat">
                          📅 {new Date(project.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {project.project_file && (
                        <button
                          className="poster-like-btn"
                          style={{ background: "#10b981" }}
                          onClick={() => window.open(`${API_BASE}/uploads/${encodeURIComponent(project.project_file)}`, '_blank')}
                        >
                          📄 Download Project
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "achievements" && (
            <div className="achievements-grid">
              {studentData.achievements.length === 0 ? (
                <p className="text-muted">No achievements yet.</p>
              ) : (
                studentData.achievements.map((achievement) => (
                  <div key={achievement.id} className="achievement-card">
                    <div className="achievement-header">
                      <h3 className="achievement-title">{achievement.title}</h3>
                      <div className="achievement-badges">
                        <span 
                          className="achievement-level"
                          style={{ backgroundColor: getLevelColor(achievement.level) }}
                        >
                          {achievement.level.toUpperCase()}
                        </span>
                        <span 
                          className="achievement-type"
                          style={{ backgroundColor: getAchievementTypeColor(achievement.achievement_type) }}
                        >
                          {achievement.achievement_type}
                        </span>
                        {achievement.is_featured && (
                          <span className="achievement-featured">⭐ Featured</span>
                        )}
                      </div>
                    </div>
                    
                    {achievement.description && (
                      <p className="achievement-description">{achievement.description}</p>
                    )}
                    
                    <div className="achievement-details">
                      {achievement.organization && (
                        <p className="achievement-org">
                          <strong>Organization:</strong> {achievement.organization}
                        </p>
                      )}
                      {achievement.achievement_date && (
                        <p className="achievement-date">
                          <strong>Date:</strong> {new Date(achievement.achievement_date).toLocaleDateString()}
                        </p>
                      )}
                      <p className="achievement-points">
                        <strong>Points:</strong> 
                        <span style={{ color: getLevelColor(achievement.level), fontWeight: "bold" }}>
                          {achievement.points}
                        </span>
                      </p>
                    </div>
                    <div className="achievement-share">
                      <button
                        className="share-btn linkedin"
                        onClick={() => handleShareAchievement(achievement.id, "linkedin")}
                      >
                        Share to LinkedIn
                      </button>
                      <button
                        className="share-btn instagram"
                        onClick={() => handleShareAchievement(achievement.id, "instagram")}
                      >
                        Share to Instagram
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentRecords;
