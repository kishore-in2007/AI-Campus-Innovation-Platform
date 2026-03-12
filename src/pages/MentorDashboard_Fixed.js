import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

function MentorDashboard() {

  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [startups, setStartups] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  // Load dynamic data
  useEffect(() => {
    const loadMentorData = async () => {
      try {
        setLoading(true);
        
        // Load students matched with mentor
        const studentsRes = await fetch("http://localhost:5000/api/network/users?role=student");
        if (studentsRes.ok) {
          const studentsData = await studentsRes.json();
          setStudents(studentsData.slice(0, 5)); // Show top 5 matched students
        }

        // Load startup projects
        const startupsRes = await fetch("http://localhost:5000/api/analytics/startup-ideas");
        if (startupsRes.ok) {
          const startupsData = await startupsRes.json();
          setStartups(startupsData.slice(0, 3)); // Show top 3 startups
        }

        // Load mentor analytics
        const analyticsRes = await fetch("http://localhost:5000/api/analytics/mentor-analytics");
        if (analyticsRes.ok) {
          const analyticsData = await analyticsRes.json();
          setAnalytics(analyticsData);
        }

      } catch (err) {
        console.error("Failed to load mentor data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadMentorData();
  }, []);

  const renderContent = () => {
    switch (activeSection) {
      case "students":
        return (
          <div className="card">
            <h3>👨‍🎓 Matched Students</h3>
            {loading ? (
              <p>Loading matched students...</p>
            ) : (
              <div>
                <p>Students matched with your AI profile and expertise.</p>
                <div className="student-list">
                  {students.map(student => (
                    <div key={student.id} className="student-item">
                      <strong>{student.name}</strong>
                      <span className="student-role">{student.role}</span>
                      {student.college && <span className="student-college">{student.college}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case "startups":
        return (
          <div className="card">
            <h3>💡 Startup Projects</h3>
            {loading ? (
              <p>Loading startup projects...</p>
            ) : (
              <div>
                <p>Review and mentor these innovative startup ideas.</p>
                <div className="startup-list">
                  {startups.map(startup => (
                    <div key={startup.id} className="startup-item">
                      <h4>{startup.title}</h4>
                      <p>{startup.description}</p>
                      <div className="startup-meta">
                        <span className="startup-domain">{startup.domain}</span>
                        <span className="startup-score">Score: {startup.ai_score}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case "analytics":
        return (
          <div className="card">
            <h3>📊 Mentorship Analytics</h3>
            {loading ? (
              <p>Loading analytics...</p>
            ) : analytics ? (
              <div className="analytics-details">
                <div className="analytics-row">
                  <span className="analytics-label">Total Mentees:</span>
                  <span className="analytics-value">{analytics.total_mentees || 0}</span>
                </div>
                <div className="analytics-row">
                  <span className="analytics-label">Active Sessions:</span>
                  <span className="analytics-value">{analytics.active_sessions || 0}</span>
                </div>
                <div className="analytics-row">
                  <span className="analytics-label">Success Rate:</span>
                  <span className="analytics-value">{analytics.success_rate || 0}%</span>
                </div>
                <div className="analytics-row">
                  <span className="analytics-label">Avg. Rating:</span>
                  <span className="analytics-value">{analytics.avg_rating || 0}/5</span>
                </div>
              </div>
            ) : (
              <p>Analytics data not available.</p>
            )}
          </div>
        );

      default:
        return (
          <>
            <div className="card">
              <h3>👨‍🎓 Students to Mentor</h3>
              <p>View students matched with you by AI.</p>
              <button className="btn" onClick={() => setActiveSection("students")}>
                View Students ({students.length})
              </button>
            </div>

            <div className="card">
              <h3>💡 Startup Projects</h3>
              <p>Review ongoing startup ideas.</p>
              <button className="btn" onClick={() => setActiveSection("startups")}>
                View Startups ({startups.length})
              </button>
            </div>

            <div className="card">
              <h3>🤝 Find Investors</h3>
              <p>Match startups with potential investors.</p>
              <button className="btn" onClick={() => navigate("/network")}>
                Find Investors
              </button>
            </div>

            <div className="card">
              <h3>📊 Mentorship Analytics</h3>
              <p>Track mentoring impact and success rate.</p>
              <button className="btn" onClick={() => setActiveSection("analytics")}>
                View Analytics
              </button>
            </div>
          </>
        );
    }
  };

  return (
    <div className="page-container">
      {/* Top Bar */}
      <div className="dashboard-header">
        <h1 className="page-title">Mentor Network</h1>
        <button
          className="profile-btn"
          onClick={() => navigate("/profile")}
        >
          View Profile
        </button>
      </div>

      <p className="page-subtitle">
        Guide students, review innovation projects, and grow your mentoring brand.
      </p>

      <div className="role-layout">
        {/* Left column: profile snapshot */}
        <aside className="role-column">
          <div className="card">
            <h3>My Mentor Snapshot</h3>
            <p>See how students discover you on the campus network.</p>
            <ul>
              <li>Active mentees: {students.length}</li>
              <li>Preferred domains: AI, Startups</li>
              <li>Next session: Not scheduled</li>
            </ul>
            <button className="btn" onClick={() => navigate("/profile")}>
              Edit headline & skills
            </button>
          </div>
        </aside>

        {/* Center column: main feed */}
        <main className="role-column">
          <div className="card-grid">
            {renderContent()}

            <div className="card">
              <h3>🤖 AI Portfolio Generator</h3>
              <p>Create your professional portfolio using AI.</p>
              <button
                className="btn"
                onClick={() => navigate("/portfolio-generator")}
              >
                Generate Portfolio
              </button>
            </div>

            <div className="card">
              <h3>💬 Mentor–Student Chat</h3>
              <p>Jump into real-time discussions with your mentees.</p>
              <button
                className="btn"
                onClick={() => navigate("/chat")}
              >
                Open Chat
              </button>
            </div>
          </div>
        </main>

        {/* Right column: suggestions */}
        <aside className="role-column">
          <div className="card">
            <h3>Suggested Startups</h3>
            <p className="page-subtitle" style={{ marginBottom: 12 }}>
              Based on your skills and interests.
            </p>
            <ul>
              <li>Smart Campus Energy · 4 students</li>
              <li>AI Healthcare Assistant · 3 students</li>
              <li>FinTech for Students · 2 students</li>
            </ul>
          </div>

          <div className="card">
            <h3>Mentor Tips</h3>
            <p>Pin a weekly office hours slot so students can easily book you.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default MentorDashboard;
