import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import "./Graph.css";

function Graph() {

  const [analytics, setAnalytics] = useState({
    student: 0,
    mentor: 0,
    alumni: 0,
    admin: 0
  });

  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const [countsRes, kpisRes] = await Promise.all([
          fetch(`${API_BASE}/api/analytics/user-counts`),
          fetch(`${API_BASE}/api/analytics/kpis`),
        ]);

        if (!countsRes.ok) {
          throw new Error("Failed to load analytics counts");
        }
        const data = await countsRes.json();
        setAnalytics({
          student: data.student || 0,
          mentor: data.mentor || 0,
          alumni: data.alumni || 0,
          admin: data.admin || 0
        });

        if (kpisRes.ok) {
          const kpiData = await kpisRes.json();
          setKpis(kpiData);
        }
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Unable to load analytics right now.");
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [API_BASE]);

  const maxCount = Math.max(
    analytics.student,
    analytics.mentor,
    analytics.alumni,
    analytics.admin,
    1 // avoid division by zero
  );

  const allZero =
    analytics.student === 0 &&
    analytics.mentor === 0 &&
    analytics.alumni === 0 &&
    analytics.admin === 0;

  return (
    <div className="graph-page">
      <Navbar role="admin" />

      <div className="dashboard">
        <div className="card-box">
          <h2>AI Campus Innovation Platform - Analytics</h2>
          <p className="text-muted">
            Unified view of how students, mentors, alumni and admins are engaging
            on your AI-powered campus innovation platform.
          </p>

          {loading && (
            <p className="text-muted">Loading analytics…</p>
          )}

          {error && !loading && (
            <p className="text-error">{error}</p>
          )}

          {!loading && !error && allZero && (
            <p className="text-muted">
              No analytics data yet. Once students, mentors, alumni and admins join,
              their distribution will appear here.
            </p>
          )}

          {!loading && !error && kpis && (
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Alumni Engagement</div>
                <div className="kpi-value">{kpis.alumni_engagement_rate || 0}%</div>
                <div className="kpi-subtext">
                  {kpis.alumni_completed_profiles || 0} / {kpis.alumni_total || 0} profiles complete
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Mentor Connections</div>
                <div className="kpi-value">{kpis.mentor_connections || 0}</div>
                <div className="kpi-subtext">
                  {kpis.mentorship_requests || 0} total requests
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Competition Participation</div>
                <div className="kpi-value">{kpis.competition_participants || 0}</div>
                <div className="kpi-subtext">Distinct students</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Portfolio Completion</div>
                <div className="kpi-value">{kpis.portfolio_completion_rate || 0}%</div>
                <div className="kpi-subtext">
                  {kpis.portfolio_completed_students || 0} students with uploads
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Hackathon Applications</div>
                <div className="kpi-value">{kpis.hackathon_applications?.total || 0}</div>
                <div className="kpi-subtext">
                  {kpis.hackathon_applications?.unique_students || 0} students · Avg {kpis.hackathon_applications?.avg_per_hackathon || 0}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Internship Applications</div>
                <div className="kpi-value">{kpis.internship_applications?.total || 0}</div>
                <div className="kpi-subtext">
                  {kpis.internship_applications?.unique_students || 0} students · Avg {kpis.internship_applications?.avg_per_internship || 0}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Active Opportunities</div>
                <div className="kpi-value">
                  {(kpis.active_opportunities?.hackathons || 0) +
                    (kpis.active_opportunities?.internships || 0)}
                </div>
                <div className="kpi-subtext">
                  {kpis.active_opportunities?.hackathons || 0} hackathons · {kpis.active_opportunities?.internships || 0} internships
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Total Users</div>
                <div className="kpi-value">{kpis.role_counts?.total || 0}</div>
                <div className="kpi-subtext">
                  {kpis.role_counts?.students || 0} students · {kpis.role_counts?.alumni || 0} alumni
                </div>
              </div>
            </div>
          )}

          {!loading && !error && !allZero && (
            <div className="analytics-bar-chart">
              {[
                { label: "Students", value: analytics.student, color: "#6366f1" },
                { label: "Mentors", value: analytics.mentor, color: "#22c55e" },
                { label: "Alumni", value: analytics.alumni, color: "#f59e0b" },
                { label: "Admins", value: analytics.admin, color: "#ef4444" }
              ].map(item => (
                <div
                  key={item.label}
                  className="bar-column"
                  tabIndex={0}
                  aria-label={`${item.label}: ${item.value}`}
                >
                  <span className="bar-value">{item.value}</span>
                  <div
                    className="bar-fill"
                    style={{
                      height: `${(item.value / maxCount) * 100}%`,
                      backgroundColor: item.color
                    }}
                  />
                  <span className="bar-label">{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Graph;
