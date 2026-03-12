import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import "./OpportunitySearch.css";

function OpportunitySearch() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchType, setSearchType] = useState("all");
  const [allData, setAllData] = useState({
    opportunities: [],
    connections: [],
    network: [],
  });
  const [openApplyKey, setOpenApplyKey] = useState(null);
  const [applyForm, setApplyForm] = useState({
    full_name: "",
    email: "",
    college: "",
    team_preference: "open",
    skill_category: "",
    resume_link: "",
    statement: "",
  });
  const [applyStatus, setApplyStatus] = useState("");
  const [hackathons, setHackathons] = useState([]);
  const [internships, setInternships] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [userSkills, setUserSkills] = useState([]);
  const [appliedKeys, setAppliedKeys] = useState({});

  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
  const authUser = JSON.parse(localStorage.getItem("authUser") || "null");

  const trackEvent = useCallback(async (eventType, metadata) => {
    try {
      await fetch(`${API_BASE}/api/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: authUser?.email,
          event_type: eventType,
          metadata,
        }),
      });
    } catch {
      // ignore
    }
  }, [API_BASE, authUser?.email]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [hackathonsRes, internshipsRes, networkRes, userRes, applicationsRes] =
          await Promise.all([
          fetch(`${API_BASE}/api/opportunities/hackathons`),
          fetch(`${API_BASE}/api/opportunities/internships`),
          fetch(
            `${API_BASE}/api/network/users${
              authUser?.email
                ? `?currentEmail=${encodeURIComponent(authUser.email)}`
                : ""
            }`
          ),
          authUser?.id
            ? fetch(
                `${API_BASE}/api/network/users/${authUser.id}${
                  authUser?.email
                    ? `?currentEmail=${encodeURIComponent(authUser.email)}`
                    : ""
                }`
              )
            : Promise.resolve(null),
          authUser?.email
            ? fetch(
                `${API_BASE}/api/opportunities/applications?userEmail=${encodeURIComponent(
                  authUser.email
                )}`
              )
            : Promise.resolve(null),
        ]);

        const hackathons = hackathonsRes.ok ? await hackathonsRes.json() : [];
        const internships = internshipsRes.ok ? await internshipsRes.json() : [];
        const network = networkRes.ok ? await networkRes.json() : [];
        const userProfile =
          userRes && userRes.ok ? await userRes.json() : null;
        const applications =
          applicationsRes && applicationsRes.ok
            ? await applicationsRes.json()
            : { hackathons: [], internships: [] };
        const skills = Array.isArray(userProfile?.skills)
          ? userProfile.skills
          : [];

        const mappedHackathons = hackathons.map((h) => ({
          id: h.id,
          title: h.title,
          company: h.organizer || h.creator_name || "Hackathon",
          type: "Hackathon",
          location: h.location || "Online",
          salary: h.rewards || "Prizes",
          deadline: h.deadline,
          description: h.description,
          prize_breakdown: h.prize_breakdown,
          judging_criteria: h.judging_criteria,
          mentor_support: h.mentor_support,
          certificates: h.certificates,
          internship_opportunities: h.internship_opportunities,
          past_winners: h.past_winners,
          max_slots: h.max_slots,
          early_bird_benefits: h.early_bird_benefits,
          incentives: h.incentives,
          seats_left: h.seats_left,
          start_date: h.start_date,
          end_date: h.end_date,
          mode: h.mode,
          eligibility: h.eligibility,
          contact_email: h.contact_email,
          application_link: h.application_link,
          kind: "hackathon",
        }));

        const mappedInternships = internships.map((i) => ({
          id: i.id,
          title: i.title,
          company: i.company || i.creator_name || "Internship",
          type: "Internship",
          location: i.location || "Onsite",
          salary: i.stipend || "Stipend",
          deadline: i.deadline,
          description: i.description,
          start_date: i.start_date,
          end_date: i.end_date,
          mode: i.mode,
          eligibility: i.eligibility,
          contact_email: i.contact_email,
          application_link: i.application_link,
          kind: "internship",
        }));

        const connections = network.filter(
          (n) => n.connection && n.connection.status === "connected"
        );

        const allOpportunities = [...mappedHackathons, ...mappedInternships];
        const suggestedList = getSuggestedOpportunities(
          allOpportunities,
          skills
        );

        setUserSkills(skills);
        setHackathons(mappedHackathons);
        setInternships(mappedInternships);
        setSuggested(suggestedList);
        setAllData({
          opportunities: allOpportunities,
          connections,
          network,
        });
        if (applications) {
          const applied = {};
          (applications.hackathons || []).forEach((h) => {
            applied[`hackathon-${h.opportunity_id}`] = true;
          });
          (applications.internships || []).forEach((i) => {
            applied[`internship-${i.opportunity_id}`] = true;
          });
          setAppliedKeys(applied);
        }
      } catch (error) {
        console.error("Failed to load data:", error);
      }
    };

    loadData();
    trackEvent("page_viewed", { page: "opportunity_search" });
  }, [API_BASE, authUser?.email, authUser?.id, trackEvent]);

  const getSuggestedOpportunities = (opportunities, skills) => {
    if (!skills || skills.length === 0) {
      return opportunities.slice(0, 4);
    }
    const scored = opportunities
      .map((opp) => {
        const haystack = [
          opp.title,
          opp.description,
          opp.eligibility,
          opp.company,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const matched = [];
        const score = skills.reduce((acc, skill) => {
          const needle = String(skill || "").toLowerCase().trim();
          if (needle && haystack.includes(needle)) {
            matched.push(skill);
            return acc + 1;
          }
          return acc;
        }, 0);
        return { ...opp, _score: score, matched_skills: matched };
      })
      .filter((opp) => opp._score > 0)
      .sort((a, b) => b._score - a._score);

    if (scored.length > 0) {
      return scored.slice(0, 4);
    }
    return opportunities.slice(0, 4);
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);

    if (query.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setSearchLoading(true);
    setShowSearchResults(true);

    await new Promise((resolve) => setTimeout(resolve, 200));

    try {
      let filteredResults = [];

      if (searchType === "all" || searchType === "opportunities") {
        const oppResults = allData.opportunities.filter((opp) =>
          [
            opp.title,
            opp.company,
            opp.type,
            opp.location,
            opp.description,
          ]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(query.toLowerCase()))
        );
        filteredResults = [
          ...filteredResults,
          ...oppResults.map((r) => ({ ...r, resultType: "opportunity" })),
        ];
      }

      if (searchType === "all" || searchType === "connections") {
        const connResults = allData.connections.filter((conn) =>
          [conn.name, conn.skills?.join(" "), conn.college]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(query.toLowerCase()))
        );
        filteredResults = [
          ...filteredResults,
          ...connResults.map((r) => ({ ...r, resultType: "connection" })),
        ];
      }

      if (searchType === "all" || searchType === "network") {
        const netResults = allData.network.filter((net) =>
          [net.name, net.skills?.join(" "), net.college, net.bio]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(query.toLowerCase()))
        );
        filteredResults = [
          ...filteredResults,
          ...netResults.map((r) => ({ ...r, resultType: "network" })),
        ];
      }

      setSearchResults(filteredResults.slice(0, 8));
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchTypeChange = (type) => {
    setSearchType(type);
    if (searchQuery.length >= 2) {
      handleSearch(searchQuery);
    }
  };

  const handleResultClick = (result) => {
    switch (result.resultType) {
      case "opportunity":
        break;
      case "connection":
        navigate(`/profile/${result.id}`);
        break;
      case "network":
        navigate(`/profile/${result.id}`);
        break;
      default:
        break;
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "Hackathon":
        return "H";
      case "Internship":
        return "I";
      case "opportunity":
        return "O";
      case "connection":
        return "C";
      case "network":
        return "N";
      default:
        return "•";
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "Hackathon":
        return "#f59e0b";
      case "Internship":
        return "#3b82f6";
      case "opportunity":
        return "#f59e0b";
      case "connection":
        return "#3b82f6";
      case "network":
        return "#8b5cf6";
      default:
        return "#64748b";
    }
  };

  const openApplyForm = (opportunity) => {
    if (!authUser?.email) {
      alert("Please log in to apply.");
      return;
    }
    const key = `${opportunity.kind}-${opportunity.id}`;
    if (appliedKeys[key]) {
      setApplyStatus("You already submitted this application.");
      setOpenApplyKey(key);
      return;
    }
    setOpenApplyKey(key);
    setApplyStatus("");
    setApplyForm({
      full_name: authUser?.name || "",
      email: authUser?.email || "",
      college: authUser?.college || "",
      team_preference: "open",
      skill_category: (userSkills && userSkills[0]) || "",
      resume_link: "",
      statement: "",
    });

    trackEvent("apply_started", {
      kind: opportunity.kind,
      opportunity_id: opportunity.id,
      title: opportunity.title,
    });
  };

  const submitApply = async (opportunity) => {
    if (!authUser?.email) {
      alert("Please log in to apply.");
      return;
    }
    const key = `${opportunity.kind}-${opportunity.id}`;
    setApplyStatus("Submitting...");
    const endpoint =
      opportunity.kind === "hackathon"
        ? `${API_BASE}/api/opportunities/hackathons/${opportunity.id}/apply`
        : `${API_BASE}/api/opportunities/internships/${opportunity.id}/apply`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: authUser.email,
          full_name: applyForm.full_name,
          email: applyForm.email,
          college: applyForm.college,
          team_preference: applyForm.team_preference,
          skill_category: applyForm.skill_category,
          resume_link: applyForm.resume_link,
          statement: applyForm.statement,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setApplyStatus(data.error || "Failed to apply.");
        return;
      }
      setApplyStatus("Application submitted.");
      setAppliedKeys((prev) => ({ ...prev, [key]: true }));
      trackEvent("submitted", {
        kind: opportunity.kind,
        opportunity_id: opportunity.id,
        title: opportunity.title,
      });
    } catch (error) {
      console.error("Apply error:", error);
      setApplyStatus("Failed to apply.");
    }
  };


  const renderSearchResult = (result) => {
    if (result.resultType === "opportunity") {
      const dateText = result.deadline ? result.deadline : "TBD";
      return (
        <div className="opportunity-details">
          <div className="detail-item">
            <span className="detail-icon">Loc</span>
            <span className="detail-text">{result.location}</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">Pay</span>
            <span className="detail-text">{result.salary}</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">Deadline</span>
            <span className="detail-text">{dateText}</span>
          </div>
        </div>
      );
    } else if (result.resultType === "connection") {
      return (
        <div className="connection-details">
          <div className="detail-item">
            <span className="detail-icon">College</span>
            <span className="detail-text">{result.college}</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">Skills</span>
            <span className="detail-text">
              {(result.skills || []).join(", ")}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">Status</span>
            <span className="detail-text">
              {result.connection?.status || "connected"}
            </span>
          </div>
        </div>
      );
    } else if (result.resultType === "network") {
      return (
        <div className="network-details">
          <div className="detail-item">
            <span className="detail-icon">Role</span>
            <span className="detail-text">{result.role}</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">College</span>
            <span className="detail-text">{result.college}</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">Skills</span>
            <span className="detail-text">
              {(result.skills || []).join(", ")}
            </span>
          </div>
        </div>
      );
    }
  };

  return (
    <div>
      <Navbar role="student" />

      <div className="opportunity-search-container">
        <div className="search-header">
          <h1 className="page-title">Comprehensive Search</h1>
          <p className="page-subtitle">
            Discover opportunities, connections, and network members across the
            campus
          </p>
        </div>

        <div className="search-container">
          <div className="search-input-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search opportunities, connections, or network members..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => searchQuery.length >= 2 && setShowSearchResults(true)}
            />
            {searchLoading && <div className="search-spinner"></div>}
          </div>

          <button className="back-btn" onClick={() => navigate("/student")}>
            Back to Dashboard
          </button>
        </div>

        <div className="search-type-filters">
          {[
            { value: "all", label: "All", icon: "N" },
            { value: "opportunities", label: "Opportunities", icon: "O" },
            { value: "connections", label: "Connections", icon: "C" },
            { value: "network", label: "Network", icon: "N" },
          ].map((type) => (
            <button
              key={type.value}
              className={`search-type-btn ${
                searchType === type.value ? "active" : ""
              }`}
              onClick={() => handleSearchTypeChange(type.value)}
            >
              <span className="type-icon">{type.icon}</span>
              <span className="type-label">{type.label}</span>
            </button>
          ))}
        </div>

        {showSearchResults && (
          <div className="search-results-container">
            {searchLoading ? (
              <div className="search-loading">
                <div className="loading-spinner"></div>
                <span>Searching...</span>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="results-grid">
                <div className="results-header">
                  <h3>Found {searchResults.length} results</h3>
                </div>
                {searchResults.map((result) => (
                  <div
                    key={`${result.resultType}-${result.id}`}
                    className="search-result-card"
                    onClick={() => handleResultClick(result)}
                  >
                    <div className="result-header">
                      <div
                        className="result-icon"
                        style={{ backgroundColor: getTypeColor(result.resultType) }}
                      >
                        {getTypeIcon(result.resultType)}
                      </div>
                      <div className="result-title-section">
                        <h3 className="result-title">
                          {result.resultType === "opportunity" && result.title}
                          {(result.resultType === "connection" ||
                            result.resultType === "network") &&
                            result.name}
                        </h3>
                        <div className="result-subtitle">
                          {result.resultType === "opportunity" && result.company}
                          {(result.resultType === "connection" ||
                            result.resultType === "network") &&
                            `${result.role} • ${(result.skills || []).join(", ")}`}
                        </div>
                      </div>
                      <div
                        className="result-type-badge"
                        style={{ backgroundColor: getTypeColor(result.resultType) }}
                      >
                        {result.resultType}
                      </div>
                    </div>

                    {renderSearchResult(result)}

                    <div className="result-footer">
                      {result.resultType === "opportunity" ? (
                        <button
                          className="action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            openApplyForm(result);
                          }}
                        >
                          Apply Now
                        </button>
                      ) : (
                        <button className="action-btn">View Profile</button>
                      )}
                      <button className="save-btn">Save</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : searchQuery.length >= 2 ? (
              <div className="no-results">
                <div className="no-results-icon">No</div>
                <h3>No results found</h3>
                <p>Try different keywords or search filters</p>
              </div>
            ) : null}
          </div>
        )}

        {!showSearchResults && (
          <div className="all-data-container">
            <div className="summary-cards">
              <div className="summary-card">
                <h3>Total Hackathons</h3>
                <p>{hackathons.length}</p>
              </div>
              <div className="summary-card">
                <h3>Total Internships</h3>
                <p>{internships.length}</p>
              </div>
              <div className="summary-card">
                <h3>My Skills</h3>
                <p>{userSkills.length > 0 ? userSkills.join(", ") : "Not set"}</p>
              </div>
            </div>

            {authUser?.role === "student" && suggested.length > 0 && (
              <div className="data-section highlight-section">
                <div className="section-header">
                  <h2>Suggested For You</h2>
                  <p>Top matches based on your skills and profile interests</p>
                </div>
                <div className="data-grid">
                  {suggested.map((opportunity) => (
                    <div
                      key={`suggested-${opportunity.kind}-${opportunity.id}`}
                      className="data-card opportunity-card suggested-card"
                      onClick={() =>
                        handleResultClick({
                          ...opportunity,
                          resultType: "opportunity",
                        })
                      }
                    >
                      <div className="card-header">
                        <div
                          className="card-icon"
                          style={{
                            backgroundColor: getTypeColor(opportunity.type),
                          }}
                        >
                          {getTypeIcon(opportunity.type)}
                        </div>
                        <div className="card-title-section">
                          <h3 className="card-title">{opportunity.title}</h3>
                          <div className="card-subtitle">
                            {opportunity.company}
                          </div>
                        </div>
                        <div
                          className="card-type-badge"
                          style={{
                            backgroundColor: getTypeColor(opportunity.type),
                          }}
                        >
                          {opportunity.type}
                        </div>
                      </div>

                      <div className="card-details">
                        {opportunity.matched_skills && opportunity.matched_skills.length > 0 && (
                          <div className="detail-item">
                            <span className="detail-icon">Match</span>
                            <span className="detail-text">
                              {opportunity.matched_skills.slice(0, 3).join(", ")}
                            </span>
                          </div>
                        )}
                        <div className="detail-item">
                          <span className="detail-icon">Deadline</span>
                          <span className="detail-text">
                            {opportunity.deadline || "TBD"}
                          </span>
                        </div>
                      </div>

                      <div className="card-footer">
                        <button
                          className="apply-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            openApplyForm(opportunity);
                          }}
                          disabled={
                            appliedKeys[`${opportunity.kind}-${opportunity.id}`]
                          }
                        >
                          {appliedKeys[`${opportunity.kind}-${opportunity.id}`]
                            ? "Submitted"
                            : "Apply Now"}
                        </button>
                        <button className="save-btn">Save</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="data-section">
              <div className="section-header">
                <h2>All Hackathons</h2>
                <p>Explore every hackathon currently available</p>
              </div>
              <div className="data-grid">
                {hackathons.map((opportunity) => (
                  <div
                    key={`hackathon-${opportunity.id}`}
                    className="data-card opportunity-card"
                    onClick={() =>
                      handleResultClick({
                        ...opportunity,
                        resultType: "opportunity",
                      })
                    }
                  >
                    <div className="card-header">
                      <div
                        className="card-icon"
                        style={{ backgroundColor: getTypeColor(opportunity.type) }}
                      >
                        {getTypeIcon(opportunity.type)}
                      </div>
                      <div className="card-title-section">
                        <h3 className="card-title">{opportunity.title}</h3>
                        <div className="card-subtitle">{opportunity.company}</div>
                      </div>
                      <div
                        className="card-type-badge"
                        style={{ backgroundColor: getTypeColor(opportunity.type) }}
                      >
                        {opportunity.type}
                      </div>
                    </div>

                    <div className="card-details">
                      <div className="detail-item">
                        <span className="detail-icon">Loc</span>
                        <span className="detail-text">{opportunity.location}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">Pay</span>
                        <span className="detail-text">{opportunity.salary}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">Deadline</span>
                        <span className="detail-text">
                          {opportunity.deadline || "TBD"}
                        </span>
                      </div>
                      {opportunity.prize_breakdown && (
                        <div className="detail-item">
                          <span className="detail-icon">Prize</span>
                          <span className="detail-text">{opportunity.prize_breakdown}</span>
                        </div>
                      )}
                      {opportunity.judging_criteria && (
                        <div className="detail-item">
                          <span className="detail-icon">Judges</span>
                          <span className="detail-text">{opportunity.judging_criteria}</span>
                        </div>
                      )}
                      {(opportunity.mentor_support ||
                        opportunity.certificates ||
                        opportunity.internship_opportunities) && (
                        <div className="detail-item">
                          <span className="detail-icon">Benefits</span>
                          <span className="detail-text">
                            {opportunity.mentor_support ? "Mentors " : ""}
                            {opportunity.certificates ? "Certificates " : ""}
                            {opportunity.internship_opportunities
                              ? "Internship opportunities"
                              : ""}
                          </span>
                        </div>
                      )}
                      {opportunity.past_winners && (
                        <div className="detail-item">
                          <span className="detail-icon">Winners</span>
                          <span className="detail-text">{opportunity.past_winners}</span>
                        </div>
                      )}
                      {opportunity.early_bird_benefits && (
                        <div className="detail-item">
                          <span className="detail-icon">Early</span>
                          <span className="detail-text">
                            {opportunity.early_bird_benefits}
                          </span>
                        </div>
                      )}
                      {opportunity.incentives && (
                        <div className="detail-item">
                          <span className="detail-icon">Incentive</span>
                          <span className="detail-text">
                            {opportunity.incentives}
                          </span>
                        </div>
                      )}
                      {opportunity.max_slots && (
                        <div className="detail-item">
                          <span className="detail-icon">Seats</span>
                          <span className="detail-text">
                            {opportunity.seats_left != null
                              ? `${Math.max(opportunity.seats_left, 0)} seats left`
                              : `${opportunity.max_slots} total seats`}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="card-footer">
                      <button
                        className="apply-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          openApplyForm(opportunity);
                        }}
                        disabled={
                          appliedKeys[
                            `${opportunity.kind}-${opportunity.id}`
                          ]
                        }
                      >
                        {appliedKeys[`${opportunity.kind}-${opportunity.id}`]
                          ? "Submitted"
                          : "Apply Now"}
                      </button>
                      <button className="save-btn">Save</button>
                    </div>

                    {openApplyKey ===
                      `${opportunity.kind}-${opportunity.id}` && (
                      <div className="apply-panel">
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="Full name"
                          value={applyForm.full_name}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              full_name: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="email"
                          placeholder="Email"
                          value={applyForm.email}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="College"
                          value={applyForm.college}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              college: e.target.value,
                            }))
                          }
                        />
                        <select
                          className="apply-input"
                          value={applyForm.team_preference}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              team_preference: e.target.value,
                            }))
                          }
                        >
                          <option value="open">Open to team</option>
                          <option value="solo">Solo</option>
                          <option value="already_have">Already have team</option>
                        </select>
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="Skill category (e.g., AI, Web, IoT)"
                          value={applyForm.skill_category}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              skill_category: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="url"
                          placeholder="Resume link (optional)"
                          value={applyForm.resume_link}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              resume_link: e.target.value,
                            }))
                          }
                        />
                        <textarea
                          className="apply-input"
                          placeholder="Short statement (optional)"
                          value={applyForm.statement}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              statement: e.target.value,
                            }))
                          }
                        />
                        <div className="apply-actions">
                          <button
                            className="apply-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              submitApply(opportunity);
                            }}
                          >
                            Submit Application
                          </button>
                          <button
                            className="save-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenApplyKey(null);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                        {applyStatus && (
                          <p className="apply-status">{applyStatus}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="data-section">
              <div className="section-header">
                <h2>Opportunities</h2>
                <p>Browse through available hackathons and internships</p>
              </div>
              <div className="data-grid">
                {allData.opportunities.map((opportunity) => (
                  <div
                    key={`${opportunity.kind}-${opportunity.id}`}
                    className="data-card opportunity-card"
                    onClick={() =>
                      handleResultClick({
                        ...opportunity,
                        resultType: "opportunity",
                      })
                    }
                  >
                    <div className="card-header">
                      <div
                        className="card-icon"
                        style={{ backgroundColor: getTypeColor(opportunity.type) }}
                      >
                        {getTypeIcon(opportunity.type)}
                      </div>
                      <div className="card-title-section">
                        <h3 className="card-title">{opportunity.title}</h3>
                        <div className="card-subtitle">{opportunity.company}</div>
                      </div>
                      <div
                        className="card-type-badge"
                        style={{ backgroundColor: getTypeColor(opportunity.type) }}
                      >
                        {opportunity.type}
                      </div>
                    </div>

                    <div className="card-details">
                      <div className="detail-item">
                        <span className="detail-icon">Loc</span>
                        <span className="detail-text">{opportunity.location}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">Pay</span>
                        <span className="detail-text">{opportunity.salary}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">Deadline</span>
                        <span className="detail-text">
                          {opportunity.deadline || "TBD"}
                        </span>
                      </div>
                    </div>

                    <div className="card-footer">
                      <button
                        className="apply-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          openApplyForm(opportunity);
                        }}
                      >
                        Apply Now
                      </button>
                      <button className="save-btn">Save</button>
                    </div>

                      {openApplyKey ===
                        `${opportunity.kind}-${opportunity.id}` && (
                        <div className="apply-panel">
                          {appliedKeys[
                            `${opportunity.kind}-${opportunity.id}`
                          ] && (
                            <p className="apply-status">
                              Application submitted.
                            </p>
                          )}
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="Full name"
                          value={applyForm.full_name}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              full_name: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="email"
                          placeholder="Email"
                          value={applyForm.email}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="College"
                          value={applyForm.college}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              college: e.target.value,
                            }))
                          }
                        />
                        <select
                          className="apply-input"
                          value={applyForm.team_preference}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              team_preference: e.target.value,
                            }))
                          }
                        >
                          <option value="open">Open to team</option>
                          <option value="solo">Solo</option>
                          <option value="already_have">Already have team</option>
                        </select>
                        <input
                          className="apply-input"
                          type="text"
                          placeholder="Skill category (e.g., AI, Web, IoT)"
                          value={applyForm.skill_category}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              skill_category: e.target.value,
                            }))
                          }
                        />
                        <input
                          className="apply-input"
                          type="url"
                          placeholder="Resume link (optional)"
                          value={applyForm.resume_link}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              resume_link: e.target.value,
                            }))
                          }
                        />
                        <textarea
                          className="apply-input"
                          placeholder="Short statement (optional)"
                          value={applyForm.statement}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              statement: e.target.value,
                            }))
                          }
                        />
                          <div className="apply-actions">
                            <button
                              className="apply-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                submitApply(opportunity);
                              }}
                              disabled={
                                appliedKeys[
                                  `${opportunity.kind}-${opportunity.id}`
                                ]
                              }
                            >
                              {appliedKeys[
                                `${opportunity.kind}-${opportunity.id}`
                              ]
                                ? "Submitted"
                                : "Submit Application"}
                            </button>
                            <button
                              className="save-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setApplyForm((prev) => ({
                                  ...prev,
                                  resume_link: "",
                                  statement: "",
                                }));
                                submitApply(opportunity);
                              }}
                              disabled={
                                appliedKeys[
                                  `${opportunity.kind}-${opportunity.id}`
                                ]
                              }
                            >
                              {appliedKeys[
                                `${opportunity.kind}-${opportunity.id}`
                              ]
                                ? "Submitted"
                                : "Register Now"}
                            </button>
                            <button
                              className="save-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenApplyKey(null);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                        {applyStatus && (
                          <p className="apply-status">{applyStatus}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="data-section">
              <div className="section-header">
                <h2>Your Connections</h2>
                <p>People you're connected with in the campus network</p>
              </div>
              <div className="data-grid">
                {allData.connections.map((connection) => (
                  <div
                    key={connection.id}
                    className="data-card connection-card"
                    onClick={() =>
                      handleResultClick({ ...connection, resultType: "connection" })
                    }
                  >
                    <div className="card-header">
                      <div className="card-avatar">
                        {connection.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="card-title-section">
                        <h3 className="card-title">{connection.name}</h3>
                        <div className="card-subtitle">
                          {(connection.skills || []).join(", ")} •{" "}
                          {connection.college}
                        </div>
                      </div>
                      <div className="connection-status" data-status="connected">
                        connected
                      </div>
                    </div>

                    <div className="card-details">
                      <div className="detail-item">
                        <span className="detail-icon">Role</span>
                        <span className="detail-text">{connection.role}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">College</span>
                        <span className="detail-text">{connection.college}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">Skills</span>
                        <span className="detail-text">
                          {(connection.skills || []).join(", ")}
                        </span>
                      </div>
                    </div>

                    <div className="card-footer">
                      <button className="view-profile-btn">View Profile</button>
                      <button className="message-btn">Message</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="data-section">
              <div className="section-header">
                <h2>Network Members</h2>
                <p>Discover and connect with mentors, students, and alumni</p>
              </div>
              <div className="data-grid">
                {allData.network.map((network) => (
                  <div
                    key={network.id}
                    className="data-card network-card"
                    onClick={() =>
                      handleResultClick({ ...network, resultType: "network" })
                    }
                  >
                    <div className="card-header">
                      <div className="card-avatar">
                        {network.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="card-title-section">
                        <h3 className="card-title">{network.name}</h3>
                        <div className="card-subtitle">
                          {network.role} • {network.college}
                        </div>
                      </div>
                      <div
                        className="card-type-badge"
                        style={{ backgroundColor: getTypeColor(network.role) }}
                      >
                        {network.role}
                      </div>
                    </div>

                    <div className="card-bio">
                      <p>{network.bio}</p>
                    </div>

                    <div className="card-details">
                      <div className="detail-item">
                        <span className="detail-icon">Skills</span>
                        <span className="detail-text">
                          {(network.skills || []).join(", ")}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">College</span>
                        <span className="detail-text">{network.college}</span>
                      </div>
                    </div>

                    <div className="card-footer">
                      <button className="connect-btn">Connect</button>
                      <button className="view-profile-btn">View Profile</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default OpportunitySearch;
