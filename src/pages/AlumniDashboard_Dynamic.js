import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

function AlumniDashboard() {

  const navigate = useNavigate();
  const [alumni, setAlumni] = useState([]);
  const [events, setEvents] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  // Load dynamic data
  useEffect(() => {
    const loadAlumniData = async () => {
      try {
        setLoading(true);
        
        // Load alumni network
        const alumniRes = await fetch("http://localhost:5000/api/network/users?role=alumni");
        if (alumniRes.ok) {
          const alumniData = await alumniRes.json();
          setAlumni(alumniData.slice(0, 6)); // Show top 6 alumni
        }

        // Load alumni events
        const eventsRes = await fetch("http://localhost:5000/api/analytics/alumni-events");
        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          setEvents(eventsData.slice(0, 3)); // Show top 3 events
        }

        // Load opportunities
        const opportunitiesRes = await fetch("http://localhost:5000/api/analytics/alumni-opportunities");
        if (opportunitiesRes.ok) {
          const opportunitiesData = await opportunitiesRes.json();
          setOpportunities(opportunitiesData.slice(0, 4)); // Show top 4 opportunities
        }

      } catch (err) {
        console.error("Failed to load alumni data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAlumniData();
  }, []);

  const renderContent = () => {
    switch (activeSection) {
      case "network":
        return (
          <div className="card">
            <h3>🎓 Alumni Network</h3>
            {loading ? (
              <p>Loading alumni network...</p>
            ) : (
              <div>
                <p>Connect with fellow alumni and expand your professional network.</p>
                <div className="alumni-list">
                  {alumni.map(person => (
                    <div key={person.id} className="alumni-item">
                      <strong>{person.name}</strong>
                      <span className="alumni-role">{person.role}</span>
                      {person.college && <span className="alumni-college">{person.college}</span>}
                      {person.bio && <p className="alumni-bio">{person.bio}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case "events":
        return (
          <div className="card">
            <h3>📅 Alumni Events</h3>
            {loading ? (
              <p>Loading events...</p>
            ) : (
              <div>
                <p>Upcoming alumni events and reunions.</p>
                <div className="events-list">
                  {events.map(event => (
                    <div key={event.id} className="event-item">
                      <h4>{event.title}</h4>
                      <p>{event.description}</p>
                      <div className="event-meta">
                        <span className="event-date">{new Date(event.date).toLocaleDateString()}</span>
                        <span className="event-location">{event.location}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case "opportunities":
        return (
          <div className="card">
            <h3>💼 Career Opportunities</h3>
            {loading ? (
              <p>Loading opportunities...</p>
            ) : (
              <div>
                <p>Exclusive job opportunities and career resources for alumni.</p>
                <div className="opportunities-list">
                  {opportunities.map(opp => (
                    <div key={opp.id} className="opportunity-item">
                      <h4>{opp.title}</h4>
                      <p>{opp.company}</p>
                      <div className="opportunity-meta">
                        <span className="opportunity-type">{opp.type}</span>
                        <span className="opportunity-salary">{opp.salary}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      default:
        return (
          <>
            <div className="card">
              <h3>🎓 Alumni Network</h3>
              <p>Connect with fellow alumni and expand your professional network.</p>
              <button className="btn" onClick={() => setActiveSection("network")}>
                View Network ({alumni.length})
              </button>
            </div>

            <div className="card">
              <h3>📅 Alumni Events</h3>
              <p>Join alumni reunions and networking events.</p>
              <button className="btn" onClick={() => setActiveSection("events")}>
                View Events ({events.length})
              </button>
            </div>

            <div className="card">
              <h3>💼 Career Opportunities</h3>
              <p>Exclusive job opportunities and career resources.</p>
              <button className="btn" onClick={() => setActiveSection("opportunities")}>
                View Opportunities ({opportunities.length})
              </button>
            </div>

            <div className="card">
              <h3>🤖 AI Portfolio Generator</h3>
              <p>Create your professional portfolio using AI.</p>
              <button className="btn" onClick={() => navigate("/portfolio-generator")}>
                Generate Portfolio
              </button>
            </div>

            <div className="card">
              <h3>💬 Alumni Chat</h3>
              <p>Connect with alumni in real-time discussions.</p>
              <button className="btn" onClick={() => navigate("/chat")}>
                Open Chat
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
        <h1 className="page-title">Alumni Network</h1>
        <button
          className="profile-btn"
          onClick={() => navigate("/profile")}
        >
          View Profile
        </button>
      </div>

      <p className="page-subtitle">
        Reconnect with classmates, share career insights, and access exclusive opportunities.
      </p>

      <div className="role-layout">
        {/* Left column: profile snapshot */}
        <aside className="role-column">
          <div className="card">
            <h3>My Alumni Profile</h3>
            <p>Stay connected with your alma mater community.</p>
            <ul>
              <li>Network connections: {alumni.length}</li>
              <li>Industry: Technology & Innovation</li>
              <li>Graduation year: 2020</li>
            </ul>
            <button className="btn" onClick={() => navigate("/profile")}>
              Edit Profile
            </button>
          </div>
        </aside>

        {/* Center column: main feed */}
        <main className="role-column">
          <div className="card-grid">
            {renderContent()}
          </div>
        </main>

        {/* Right column: suggestions */}
        <aside className="role-column">
          <div className="card">
            <h3>Featured Alumni</h3>
            <p className="page-subtitle" style={{ marginBottom: 12 }}>
              Successful graduates making an impact.
            </p>
            <ul>
              <li>Sarah Chen · VP at Google</li>
              <li>Michael Kumar · Founder at TechStart</li>
              <li>Emily Davis · Senior Engineer at Microsoft</li>
            </ul>
          </div>

          <div className="card">
            <h3>Alumni Benefits</h3>
            <p>Exclusive resources and opportunities for graduates.</p>
            <ul>
              <li>🎓 Career counseling</li>
              <li>💼 Job board access</li>
              <li>🤝 Mentorship programs</li>
              <li>📅 Event invitations</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default AlumniDashboard;
