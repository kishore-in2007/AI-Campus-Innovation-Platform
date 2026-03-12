import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import "../App.css";
import "./AdminDashboard.css";

function AdminDashboard() {

  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await fetch("http://localhost:5000/api/analytics/");
        if (!res.ok) {
          throw new Error(`Failed to load analytics (${res.status})`);
        }
        const data = await res.json();
        setAnalytics(data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Unable to load live campus analytics right now.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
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

  return (
    <div>

      <Navbar role="admin" />

      {/* Header */}
      <div className="dashboard-header">
        <h1 className="page-title">Admin Intelligence Dashboard</h1>

        <button
          className="profile-btn"
          onClick={() => navigate("/profile")}
        >
          My Profile
        </button>
      </div>

      <div className="dashboard">

        <div className="card-box">
          <h3>🧠 AI Portfolio Generator</h3>
          <p>Create AI generated portfolios for innovation projects.</p>

          <button
            className="btn"
            onClick={() => navigate("/portfolio-generator")}
          >
            Open Generator
          </button>
        </div>

        <div className="card-box">
          <h3>📊 Community Snapshot</h3>
          {loading && <p className="text-muted">Loading live analytics…</p>}
          {error && !loading && <p className="text-error">{error}</p>}

          {analytics && !loading && !error && (
            <div className="analytics-summary">
              <div className="summary-item">
                <span className="summary-label">Students</span>
                <span className="summary-value">
                  {analytics.user_counts?.student ?? 0}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Mentors</span>
                <span className="summary-value">
                  {analytics.user_counts?.mentor ?? 0}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Alumni</span>
                <span className="summary-value">
                  {analytics.user_counts?.alumni ?? 0}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Admins</span>
                <span className="summary-value">
                  {analytics.user_counts?.admin ?? 0}
                </span>
              </div>
            </div>
          )}

          <button
            className="btn"
            style={{ marginTop: "16px" }}
            onClick={() => navigate("/graph")}
          >
            Open Detailed Analytics
          </button>
        </div>

        {analytics && analytics.recent_projects && (
          <div className="card-box">
            <h3>🚀 Recent Innovation Projects</h3>
            {analytics.recent_projects.length === 0 ? (
              <p className="text-muted">No projects submitted yet.</p>
            ) : (
              <ul>
                {analytics.recent_projects.map((p) => (
                  <li key={p.id}>
                    <strong>{p.title}</strong> by {p.user_name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {analytics && analytics.top_skills && (
          <div className="card-box">
            <h3>🧠 Top Campus Skills</h3>
            <div className="skills-pill-row">
              {analytics.top_skills.map((s) => (
                <span key={s.skill_name} className="skill-pill">
                  {s.skill_name} · {s.count}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="card-box">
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

        <div className="card-box">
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

        <div className="card-box">
          <h3>My Posted Opportunities</h3>
          <div className="opportunity-list">
            {myHackathons.length === 0 && myInternships.length === 0 && (
              <p>No opportunities posted yet.</p>
            )}
            {myHackathons.map((h) => (
              <div key={`hack-${h.id}`} className="opportunity-item">
                <strong>{h.title}</strong>
                <p>Hackathon • Applicants: {h.applicant_count || 0}</p>
                <button className="btn" onClick={() => loadHackathonApplicants(h.id)}>
                  View Applicants
                </button>
                {hackathonApplicants[h.id] && (
                  <div className="applicant-list">
                    {hackathonApplicants[h.id].length === 0 ? (
                      <div className="applicant-item">No applications yet.</div>
                    ) : (
                      hackathonApplicants[h.id].map((a) => (
                        <div key={a.id} className="applicant-item">
                          {a.full_name || a.user_name} • {a.email}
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
                <button className="btn" onClick={() => loadInternshipApplicants(i.id)}>
                  View Applicants
                </button>
                {internshipApplicants[i.id] && (
                  <div className="applicant-list">
                    {internshipApplicants[i.id].length === 0 ? (
                      <div className="applicant-item">No applications yet.</div>
                    ) : (
                      internshipApplicants[i.id].map((a) => (
                        <div key={a.id} className="applicant-item">
                          {a.full_name || a.user_name} • {a.email}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}

export default AdminDashboard;
