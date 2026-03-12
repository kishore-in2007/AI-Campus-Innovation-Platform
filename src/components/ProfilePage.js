import { useContext, useEffect, useState } from "react";
import Navbar from "./Navbar";
import { AuthContext } from "../context/AuthContext";
import "../pages/ProfilePage.css";

function ProfilePage() {
  const { user, setUser } = useContext(AuthContext);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    role: "student",
    college: "",
    bio: "",
    linkedin_url: "",
    instagram_url: "",
    facebook_url: "",
    phone: "",
  });

  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [linkedinData, setLinkedinData] = useState({
    headline: "",
    summary: "",
    achievements: [],
    posts: [],
  });
  const [linkedinText, setLinkedinText] = useState("");
  const [linkedinSyncing, setLinkedinSyncing] = useState(false);
  const [linkedinFile, setLinkedinFile] = useState(null);
  const [linkedinProvider, setLinkedinProvider] = useState("ollama");

  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
  const authUser = user || JSON.parse(localStorage.getItem("authUser") || "null");

  useEffect(() => {
    const loadProfile = async () => {
      if (!authUser?.token) {
        setError("You are not logged in.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${authUser.token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.message || data.error || "Failed to load profile.");
          return;
        }

        setProfile({
          name: data.name || "",
          email: data.email || "",
          role: data.role || "student",
          college: data.college || "",
          bio: data.bio || "",
          linkedin_url: data.linkedin_url || "",
          instagram_url: data.instagram_url || "",
          facebook_url: data.facebook_url || "",
          phone: data.phone || "",
        });
        setSkills(Array.isArray(data.skills) ? data.skills : []);
        const li = data.linkedin_data || {};
        setLinkedinData({
          headline: li.headline || "",
          summary: li.summary || "",
          achievements: Array.isArray(li.achievements) ? li.achievements : [],
          posts: Array.isArray(li.posts) ? li.posts : [],
        });
      } catch (err) {
        setError("Unable to reach server.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const addSkill = () => {
    const newSkill = skillInput.trim();
    if (!newSkill) return;
    if (skills.includes(newSkill)) {
      alert("Skill already added");
      return;
    }
    setSkills((prev) => [...prev, newSkill]);
    setSkillInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  };

  const removeSkill = (index) => {
    setSkills((prev) => prev.filter((_, i) => i !== index));
  };

  const saveProfile = async () => {
    if (!authUser?.token) {
      alert("You are not logged in.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.token}`,
        },
        body: JSON.stringify({
          name: profile.name,
          college: profile.college,
          bio: profile.bio,
          linkedin_url: profile.linkedin_url,
          instagram_url: profile.instagram_url,
          facebook_url: profile.facebook_url,
          phone: profile.phone,
          skills,
          profile_completed: true,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || data.error || "Failed to update profile.");
        return;
      }

      setEditMode(false);
    } catch (err) {
      setError("Unable to reach server.");
    } finally {
      setSaving(false);
    }
  };

  const persistProfile = async (nextProfile) => {
    if (!authUser?.token) return false;
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.token}`,
        },
        body: JSON.stringify({
          name: nextProfile.name,
          college: nextProfile.college,
          bio: nextProfile.bio,
          linkedin_url: nextProfile.linkedin_url,
          instagram_url: nextProfile.instagram_url,
          facebook_url: nextProfile.facebook_url,
          phone: nextProfile.phone,
          skills,
          profile_completed: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || data.error || "Failed to update profile.");
        return false;
      }
      return true;
    } catch (err) {
      setError("Unable to reach server.");
      return false;
    }
  };

  const applyLinkedInToProfile = async (li) => {
    const nextProfile = { ...profile };
    let changed = false;

    if (li.summary) {
      const prevAuto = linkedinData.summary || "";
      if (!nextProfile.bio || nextProfile.bio === prevAuto) {
        nextProfile.bio = li.summary;
        changed = true;
      }
    }

    if (changed) {
      setProfile(nextProfile);
      await persistProfile(nextProfile);
    }
  };

  const syncLinkedIn = async () => {
    if (!authUser?.token) {
      alert("You are not logged in.");
      return;
    }
    if (!linkedinText.trim()) {
      alert("Please paste your LinkedIn profile text.");
      return;
    }

    setLinkedinSyncing(true);
    try {
      const res = await fetch(`${API_BASE}/api/linkedin/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authUser.token}`,
        },
        body: JSON.stringify({
          profile_text: linkedinText,
          linkedin_url: profile.linkedin_url || undefined,
          provider: linkedinProvider,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "LinkedIn sync failed.");
        return;
      }
      const li = data.linkedin_data || {};
      setLinkedinData({
        headline: li.headline || "",
        summary: li.summary || "",
        achievements: Array.isArray(li.achievements) ? li.achievements : [],
        posts: Array.isArray(li.posts) ? li.posts : [],
      });
      if (data.updated_role) {
        const nextProfile = { ...profile, role: data.updated_role };
        setProfile(nextProfile);
        const updatedUser = { ...(authUser || {}), role: data.updated_role };
        setUser(updatedUser);
        localStorage.setItem("authUser", JSON.stringify(updatedUser));
      }
      await applyLinkedInToProfile(li);
      setLinkedinText("");
    } catch (err) {
      setError("Unable to reach server.");
    } finally {
      setLinkedinSyncing(false);
    }
  };

  const syncLinkedInFile = async () => {
    if (!authUser?.token) {
      alert("You are not logged in.");
      return;
    }
    if (!linkedinFile) {
      alert("Please select a file to analyze.");
      return;
    }

    setLinkedinSyncing(true);
    try {
      const formData = new FormData();
      formData.append("file", linkedinFile);
      formData.append("provider", linkedinProvider);

      const res = await fetch(`${API_BASE}/api/linkedin/sync-file`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authUser.token}`,
        },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "File analysis failed.");
        return;
      }
      const li = data.linkedin_data || {};
      setLinkedinData({
        headline: li.headline || "",
        summary: li.summary || "",
        achievements: Array.isArray(li.achievements) ? li.achievements : [],
        posts: Array.isArray(li.posts) ? li.posts : [],
      });
      if (data.updated_role) {
        const nextProfile = { ...profile, role: data.updated_role };
        setProfile(nextProfile);
        const updatedUser = { ...(authUser || {}), role: data.updated_role };
        setUser(updatedUser);
        localStorage.setItem("authUser", JSON.stringify(updatedUser));
      }
      await applyLinkedInToProfile(li);
      setLinkedinFile(null);
    } catch (err) {
      setError("Unable to reach server.");
    } finally {
      setLinkedinSyncing(false);
    }
  };

  return (
    <div>
      <Navbar role={authUser?.role} />

      <div className="profile-container">
        <div className="profile-card">
          <h2>My Profile</h2>
          <p className="subtitle">Manage your public profile details</p>

          {loading && <p className="profile-error">Loading profile...</p>}
          {error && !loading && <p className="profile-error">{error}</p>}

          {!loading && (
            <>
              <label>Name</label>
              <input
                type="text"
                name="name"
                value={profile.name}
                onChange={handleChange}
                disabled={!editMode}
              />

              <label>Email</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleChange}
                disabled
              />

              <label>Role</label>
              <select
                name="role"
                value={profile.role}
                onChange={handleChange}
                disabled
                className="role-select"
              >
                <option value="student">Student</option>
                <option value="mentor">Mentor</option>
                <option value="alumni">Alumni</option>
                <option value="admin">Admin</option>
              </select>

              <label>College</label>
              <input
                type="text"
                name="college"
                value={profile.college}
                onChange={handleChange}
                disabled={!editMode}
              />

              <label>LinkedIn URL</label>
              <input
                type="url"
                name="linkedin_url"
                value={profile.linkedin_url}
                onChange={handleChange}
                disabled={!editMode}
              />

              <label>Instagram URL</label>
              <input
                type="url"
                name="instagram_url"
                value={profile.instagram_url}
                onChange={handleChange}
                disabled={!editMode}
              />

              <label>Facebook URL</label>
              <input
                type="url"
                name="facebook_url"
                value={profile.facebook_url}
                onChange={handleChange}
                disabled={!editMode}
              />

              <label>Mobile Number</label>
              <input
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                disabled={!editMode}
                placeholder="+91 90000 00000"
              />

              <label>Bio</label>
              <textarea
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                disabled={!editMode}
              />

              <div className="skills-section">
                <h3>Skills</h3>
                <div className="skill-input">
                  <input
                    type="text"
                    placeholder="Enter skill (Press Enter)"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={!editMode}
                  />
                  {editMode && <button onClick={addSkill}>Add</button>}
                </div>

                <div className="skills-list">
                  {skills.length === 0 ? (
                    <p className="no-skill">No skills added</p>
                  ) : (
                    skills.map((skill, index) => (
                      <div className="skill-chip" key={index}>
                        {skill}
                        {editMode && (
                          <span
                            className="remove-skill"
                            onClick={() => removeSkill(index)}
                          >
                            x
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {!editMode && (
                <div className="skills-section">
                  <h3>LinkedIn Insights</h3>
                  {linkedinData.headline && (
                    <p className="text-muted">{linkedinData.headline}</p>
                  )}
                  {linkedinData.summary && (
                    <p className="text-muted">{linkedinData.summary}</p>
                  )}
                  {linkedinData.achievements.length > 0 && (
                    <>
                      <h4 style={{ marginTop: 12, marginBottom: 6 }}>Achievements</h4>
                      <ul className="network-list">
                        {linkedinData.achievements.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {linkedinData.posts.length > 0 && (
                    <>
                      <h4 style={{ marginTop: 12, marginBottom: 6 }}>Posts</h4>
                      <ul className="network-list">
                        {linkedinData.posts.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}

              <div className="skills-section">
                <h3>Import LinkedIn Profile Text</h3>
                <label>Analysis Provider</label>
                <select
                  className="role-select"
                  value={linkedinProvider}
                  onChange={(e) => setLinkedinProvider(e.target.value)}
                >
                  <option value="ollama">Ollama (Local)</option>
                </select>
                <textarea
                  className="profile-textarea"
                  placeholder="Paste your LinkedIn profile text, achievements, or posts here..."
                  value={linkedinText}
                  onChange={(e) => setLinkedinText(e.target.value)}
                  rows={6}
                />
                <button
                  className="save-btn"
                  onClick={syncLinkedIn}
                  disabled={linkedinSyncing}
                  style={{ marginTop: 8 }}
                >
                  {linkedinSyncing ? "Analyzing..." : "Analyze LinkedIn Text"}
                </button>
              </div>

              <div className="skills-section">
                <h3>Analyze Image or Document</h3>
                <label>Analysis Provider</label>
                <select
                  className="role-select"
                  value={linkedinProvider}
                  onChange={(e) => setLinkedinProvider(e.target.value)}
                >
                  <option value="ollama">Ollama (Local)</option>
                </select>
                <input
                  type="file"
                  className="profile-file"
                  accept=".png,.jpg,.jpeg,.webp,.txt,.md,.pdf,.docx"
                  onChange={(e) => setLinkedinFile(e.target.files?.[0] || null)}
                />
                <button
                  className="save-btn"
                  onClick={syncLinkedInFile}
                  disabled={linkedinSyncing}
                  style={{ marginTop: 8 }}
                >
                  {linkedinSyncing ? "Analyzing..." : "Analyze File"}
                </button>
                <p className="text-muted" style={{ marginTop: 6 }}>
                  Images require a vision model. PDF/DOCX support needs optional
                  libraries on the backend.
                </p>
              </div>

              <div className="profile-buttons">
                {!editMode ? (
                  <button className="edit-btn" onClick={() => setEditMode(true)}>
                    Edit Profile
                  </button>
                ) : (
                  <button className="save-btn" onClick={saveProfile} disabled={saving}>
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
