import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";
import "./MentorDashboard.css";
import MentorshipChart from "../components/MentorshipChart";

function MentorDashboard() {

  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [startups, setStartups] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [hackathonForm, setHackathonForm] = useState({
    title: "",
    description: "",
    organizer: "",
    location: "",
    mode: "online",
    start_date: "",
    end_date: "",
    deadline: "",
    eligibility: "",
    rewards: "",
    prize_breakdown: "",
    judging_criteria: "",
    mentor_support: false,
    certificates: false,
    internship_opportunities: false,
    past_winners: "",
    max_slots: "",
    early_bird_benefits: "",
    incentives: "Top 50 registrants get mentoring slot.\nParticipation certificate for every registered student.",
    contact_email: "",
    application_link: ""
  });
  const [internshipForm, setInternshipForm] = useState({
    title: "",
    description: "",
    company: "",
    location: "",
    mode: "onsite",
    start_date: "",
    end_date: "",
    deadline: "",
    stipend: "",
    eligibility: "",
    contact_email: "",
    application_link: ""
  });
  const [myHackathons, setMyHackathons] = useState([]);
  const [myInternships, setMyInternships] = useState([]);
  const [hackathonApplicants, setHackathonApplicants] = useState({});
  const [internshipApplicants, setInternshipApplicants] = useState({});
  const [opportunityNote, setOpportunityNote] = useState("");

  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
  const authUser = JSON.parse(localStorage.getItem("authUser") || "null");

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

  const loadMyOpportunities = async () => {
    if (!authUser?.id) return;
    try {
      const [hackathonsRes, internshipsRes] = await Promise.all([
        fetch(`${API_BASE}/api/opportunities/hackathons`),
        fetch(`${API_BASE}/api/opportunities/internships`)
      ]);
      const hackathons = hackathonsRes.ok ? await hackathonsRes.json() : [];
      const internships = internshipsRes.ok ? await internshipsRes.json() : [];
      setMyHackathons(hackathons.filter((h) => h.created_by === authUser.id));
      setMyInternships(internships.filter((i) => i.created_by === authUser.id));
    } catch (err) {
      console.error("Failed to load opportunities:", err);
    }
  };

  useEffect(() => {
    loadMyOpportunities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateHackathon = async () => {
    if (!authUser?.email) {
      alert("Please log in.");
      return;
    }
    if (!hackathonForm.title || !hackathonForm.description) {
      alert("Title and description are required.");
      return;
    }
    setOpportunityNote("");
    try {
      const res = await fetch(`${API_BASE}/api/opportunities/hackathons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...hackathonForm, userEmail: authUser.email })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOpportunityNote(data.error || "Failed to create hackathon.");
        return;
      }
      setOpportunityNote("Hackathon posted.");
      setHackathonForm({
        title: "",
        description: "",
        organizer: "",
        location: "",
        mode: "online",
        start_date: "",
        end_date: "",
        deadline: "",
        eligibility: "",
        rewards: "",
        prize_breakdown: "",
        judging_criteria: "",
        mentor_support: false,
        certificates: false,
        internship_opportunities: false,
        past_winners: "",
        max_slots: "",
        early_bird_benefits: "",
        incentives: "Top 50 registrants get mentoring slot.\nParticipation certificate for every registered student.",
        contact_email: "",
        application_link: ""
      });
      loadMyOpportunities();
    } catch (err) {
      console.error(err);
      setOpportunityNote("Failed to create hackathon.");
    }
  };

  const handleCreateInternship = async () => {
    if (!authUser?.email) {
      alert("Please log in.");
      return;
    }
    if (!internshipForm.title || !internshipForm.description) {
      alert("Title and description are required.");
      return;
    }
    setOpportunityNote("");
    try {
      const res = await fetch(`${API_BASE}/api/opportunities/internships`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...internshipForm, userEmail: authUser.email })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOpportunityNote(data.error || "Failed to create internship.");
        return;
      }
      setOpportunityNote("Internship posted.");
      setInternshipForm({
        title: "",
        description: "",
        company: "",
        location: "",
        mode: "onsite",
        start_date: "",
        end_date: "",
        deadline: "",
        stipend: "",
        eligibility: "",
        contact_email: "",
        application_link: ""
      });
      loadMyOpportunities();
    } catch (err) {
      console.error(err);
      setOpportunityNote("Failed to create internship.");
    }
  };

  const loadHackathonApplicants = async (hackathonId) => {
    if (!authUser?.email) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/opportunities/hackathons/${hackathonId}/applications?userEmail=${encodeURIComponent(authUser.email)}`
      );
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        return;
      }
      setHackathonApplicants((prev) => ({ ...prev, [hackathonId]: data }));
    } catch (err) {
      console.error(err);
    }
  };

  const loadInternshipApplicants = async (internshipId) => {
    if (!authUser?.email) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/opportunities/internships/${internshipId}/applications?userEmail=${encodeURIComponent(authUser.email)}`
      );
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        return;
      }
      setInternshipApplicants((prev) => ({ ...prev, [internshipId]: data }));
    } catch (err) {
      console.error(err);
    }
  };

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
                
                {/* Mentorship Growth Charts */}
                <div className="charts-section" style={{ marginTop: '30px' }}>
                  <h4 style={{ marginBottom: '20px', color: '#1f2937' }}>📈 Mentorship Growth Analytics</h4>
                  
                  <div style={{ marginBottom: '30px' }}>
                    <MentorshipChart 
                      data={[
                        { label: 'Jan', value: 2 },
                        { label: 'Feb', value: 4 },
                        { label: 'Mar', value: 6 },
                        { label: 'Apr', value: 8 },
                        { label: 'May', value: 10 },
                        { label: 'Jun', value: 12 }
                      ]}
                      title="Mentee Growth Over Time"
                    />
                  </div>
                  
                  <div style={{ marginBottom: '30px' }}>
                    <MentorshipChart 
                      data={[
                        { label: 'Jan', value: 3.2 },
                        { label: 'Feb', value: 3.5 },
                        { label: 'Mar', value: 3.8 },
                        { label: 'Apr', value: 4.0 },
                        { label: 'May', value: 4.1 },
                        { label: 'Jun', value: 4.2 }
                      ]}
                      title="Average Mentor Rating Progress"
                    />
                  </div>
                  
                  <div>
                    <MentorshipChart 
                      data={[
                        { label: 'Jan', value: 75 },
                        { label: 'Feb', value: 78 },
                        { label: 'Mar', value: 82 },
                        { label: 'Apr', value: 85 },
                        { label: 'May', value: 85 },
                        { label: 'Jun', value: 85 }
                      ]}
                      title="Success Rate Trend (%)"
                    />
                  </div>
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
              <h3>Post Hackathon</h3>
              <div className="opportunity-form">
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Title"
                  value={hackathonForm.title}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
                <textarea
                  className="opportunity-textarea"
                  placeholder="Description"
                  value={hackathonForm.description}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Organizer"
                  value={hackathonForm.organizer}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, organizer: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Location"
                  value={hackathonForm.location}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, location: e.target.value }))
                  }
                />
                <select
                  className="opportunity-select"
                  value={hackathonForm.mode}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, mode: e.target.value }))
                  }
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="hybrid">Hybrid</option>
                </select>
                <input
                  className="opportunity-input"
                  type="date"
                  value={hackathonForm.start_date}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, start_date: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="date"
                  value={hackathonForm.end_date}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, end_date: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="date"
                  value={hackathonForm.deadline}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, deadline: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Rewards"
                  value={hackathonForm.rewards}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, rewards: e.target.value }))
                  }
                />
                <textarea
                  className="opportunity-textarea"
                  placeholder="Prize breakdown"
                  value={hackathonForm.prize_breakdown}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, prize_breakdown: e.target.value }))
                  }
                />
                <textarea
                  className="opportunity-textarea"
                  placeholder="Judging criteria"
                  value={hackathonForm.judging_criteria}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, judging_criteria: e.target.value }))
                  }
                />
                <label>
                  <input
                    type="checkbox"
                    checked={hackathonForm.mentor_support}
                    onChange={(e) =>
                      setHackathonForm((prev) => ({ ...prev, mentor_support: e.target.checked }))
                    }
                  />
                  Mentor support available
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={hackathonForm.certificates}
                    onChange={(e) =>
                      setHackathonForm((prev) => ({ ...prev, certificates: e.target.checked }))
                    }
                  />
                  Certificates provided
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={hackathonForm.internship_opportunities}
                    onChange={(e) =>
                      setHackathonForm((prev) => ({
                        ...prev,
                        internship_opportunities: e.target.checked
                      }))
                    }
                  />
                  Internship opportunities
                </label>
                <textarea
                  className="opportunity-textarea"
                  placeholder="Past winners or sample projects"
                  value={hackathonForm.past_winners}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, past_winners: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="number"
                  placeholder="Max slots (e.g., 60)"
                  value={hackathonForm.max_slots}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, max_slots: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Early-bird benefits (e.g., swag, priority mentors)"
                  value={hackathonForm.early_bird_benefits}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({
                      ...prev,
                      early_bird_benefits: e.target.value
                    }))
                  }
                />
                <textarea
                  className="opportunity-textarea"
                  placeholder="Incentives"
                  value={hackathonForm.incentives}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, incentives: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Eligibility"
                  value={hackathonForm.eligibility}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, eligibility: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="email"
                  placeholder="Contact email"
                  value={hackathonForm.contact_email}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, contact_email: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="url"
                  placeholder="Application link (optional)"
                  value={hackathonForm.application_link}
                  onChange={(e) =>
                    setHackathonForm((prev) => ({ ...prev, application_link: e.target.value }))
                  }
                />
                <div className="opportunity-actions">
                  <button className="btn" onClick={handleCreateHackathon}>
                    Post Hackathon
                  </button>
                </div>
                {opportunityNote && <p>{opportunityNote}</p>}
              </div>
            </div>

            <div className="card">
              <h3>Post Internship</h3>
              <div className="opportunity-form">
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Title"
                  value={internshipForm.title}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
                <textarea
                  className="opportunity-textarea"
                  placeholder="Description"
                  value={internshipForm.description}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Company"
                  value={internshipForm.company}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, company: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Location"
                  value={internshipForm.location}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, location: e.target.value }))
                  }
                />
                <select
                  className="opportunity-select"
                  value={internshipForm.mode}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, mode: e.target.value }))
                  }
                >
                  <option value="onsite">Onsite</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                </select>
                <input
                  className="opportunity-input"
                  type="date"
                  value={internshipForm.start_date}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, start_date: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="date"
                  value={internshipForm.end_date}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, end_date: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="date"
                  value={internshipForm.deadline}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, deadline: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Stipend"
                  value={internshipForm.stipend}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, stipend: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="text"
                  placeholder="Eligibility"
                  value={internshipForm.eligibility}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, eligibility: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="email"
                  placeholder="Contact email"
                  value={internshipForm.contact_email}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, contact_email: e.target.value }))
                  }
                />
                <input
                  className="opportunity-input"
                  type="url"
                  placeholder="Application link (optional)"
                  value={internshipForm.application_link}
                  onChange={(e) =>
                    setInternshipForm((prev) => ({ ...prev, application_link: e.target.value }))
                  }
                />
                <div className="opportunity-actions">
                  <button className="btn" onClick={handleCreateInternship}>
                    Post Internship
                  </button>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>My Posted Opportunities</h3>
              <div className="opportunity-list">
                {myHackathons.length === 0 && myInternships.length === 0 && (
                  <p>No opportunities posted yet.</p>
                )}
                {myHackathons.map((h) => (
                  <div key={`hack-${h.id}`} className="opportunity-item">
                    <strong>{h.title}</strong>
                    <p>Hackathon • Applicants: {h.applicant_count || 0}</p>
                    <button
                      className="btn"
                      onClick={() => {
                        if (hackathonApplicants[h.id]) {
                          setHackathonApplicants((prev) => {
                            const next = { ...prev };
                            delete next[h.id];
                            return next;
                          });
                        } else {
                          loadHackathonApplicants(h.id);
                        }
                      }}
                    >
                      {hackathonApplicants[h.id] ? "Hide Applicants" : "View Applicants"}
                    </button>
                    {hackathonApplicants[h.id] && (
                      <div className="applicant-list">
                        {hackathonApplicants[h.id].length === 0 ? (
                          <div className="applicant-item">No applications yet.</div>
                        ) : (
                          hackathonApplicants[h.id].map((a) => (
                            <div key={a.id} className="applicant-item">
                              <strong>{a.full_name || a.user_name}</strong> ? {a.email}
                              <div className="text-muted" style={{ marginTop: 4 }}>
                                {a.college || "College N/A"} ? {a.team_preference || "Team pref N/A"} ? {a.skill_category || "Skill N/A"}
                              </div>
                              {a.resume_link && (
                                <div style={{ marginTop: 6 }}>
                                  <button
                                    className="btn"
                                    onClick={() => window.open(a.resume_link, "_blank")}
                                  >
                                    View Resume
                                  </button>
                                </div>
                              )}
                              {a.statement && (
                                <div className="text-muted" style={{ marginTop: 6 }}>
                                  {a.statement}
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {myInternships.map((i) => (
                  <div key={`intern-${i.id}`} className="opportunity-item">
                    <strong>{i.title}</strong>
                    <p>Internship • Applicants: {i.applicant_count || 0}</p>
                    <button
                      className="btn"
                      onClick={() => {
                        if (internshipApplicants[i.id]) {
                          setInternshipApplicants((prev) => {
                            const next = { ...prev };
                            delete next[i.id];
                            return next;
                          });
                        } else {
                          loadInternshipApplicants(i.id);
                        }
                      }}
                    >
                      {internshipApplicants[i.id] ? "Hide Applicants" : "View Applicants"}
                    </button>
                    {internshipApplicants[i.id] && (
                      <div className="applicant-list">
                        {internshipApplicants[i.id].length === 0 ? (
                          <div className="applicant-item">No applications yet.</div>
                        ) : (
                          internshipApplicants[i.id].map((a) => (
                            <div key={a.id} className="applicant-item">
                              <strong>{a.full_name || a.user_name}</strong> ? {a.email}
                              <div className="text-muted" style={{ marginTop: 4 }}>
                                {a.college || "College N/A"} ? {a.team_preference || "Team pref N/A"} ? {a.skill_category || "Skill N/A"}
                              </div>
                              {a.resume_link && (
                                <div style={{ marginTop: 6 }}>
                                  <button
                                    className="btn"
                                    onClick={() => window.open(a.resume_link, "_blank")}
                                  >
                                    View Resume
                                  </button>
                                </div>
                              )}
                              {a.statement && (
                                <div className="text-muted" style={{ marginTop: 6 }}>
                                  {a.statement}
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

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
              <h3>� Mentor–Student Chat</h3>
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
