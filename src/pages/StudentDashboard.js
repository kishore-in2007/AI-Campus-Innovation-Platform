import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import StudentPerformanceChart from "../components/StudentPerformanceChart";
import { AuthContext } from "../context/AuthContext";
import JSZip from "jszip";
import "./StudentDashboard.css";

function StudentDashboard() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [projectFile, setProjectFile] = useState(null);
  const [folderFiles, setFolderFiles] = useState([]);
  const [projectDesc, setProjectDesc] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectType, setProjectType] = useState("project");
  const [myProjects, setMyProjects] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);

  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
  const authUser = user || JSON.parse(localStorage.getItem("authUser") || "null");

  const loadMyProjects = async () => {
    if (!authUser?.id) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/student-records/student/${authUser.id}/records`
      );
      if (!res.ok) return;
      const data = await res.json();
      const posters = (data.posters || []).map((p) => ({
        id: `poster-${p.id}`,
        title: p.title,
        project_type: "poster",
        file_path: p.poster_image,
        created_at: p.created_at,
      }));
      const achievements = (data.achievements || []).map((a) => ({
        id: `achievement-${a.id}`,
        title: a.title,
        project_type: "achievement",
        file_path: a.certificate_image,
        created_at: a.created_at,
      }));
      const projects = (data.projects || []).map((p) => ({
        id: `project-${p.id}`,
        title: p.title,
        project_type: "project",
        file_path: p.project_file,
        created_at: p.created_at,
      }));
      const combined = [...posters, ...achievements, ...projects].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      setMyProjects(combined);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadMyProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPerformance = async () => {
    if (!authUser?.id) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/student-records/performance?user_id=${authUser.id}&months=6`
      );
      if (!res.ok) return;
      const data = await res.json();
      setPerformanceData(Array.isArray(data) ? data : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadPerformance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authUser?.role === "student") {
      const redirectKey = "student_opportunity_redirected";
      const alreadyRedirected = sessionStorage.getItem(redirectKey) === "true";
      if (!alreadyRedirected) {
        sessionStorage.setItem(redirectKey, "true");
        navigate("/opportunity-search", { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.role]);

  const loadNotifications = async () => {
    if (!authUser?.email) return;
    try {
      await fetch(`${API_BASE}/api/notifications/reminders/hackathons`, {
        method: "POST",
      });
      const res = await fetch(
        `${API_BASE}/api/notifications?userEmail=${encodeURIComponent(authUser.email)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpload = async () => {
    if (!projectDesc || !projectTitle) {
      alert("Please enter title and description");
      return;
    }

    if (!authUser?.email) {
      alert("Please log in to upload.");
      return;
    }

    if (!projectFile && folderFiles.length === 0) {
      alert("Please select a file or folder to upload.");
      return;
    }

    setUploading(true);
    setUploadNote("");
    try {
      let fileToUpload = projectFile;

      if (!fileToUpload && folderFiles.length > 0) {
        setUploadNote("Zipping folder...");
        const zip = new JSZip();
        folderFiles.forEach((f) => {
          const relPath =
            f.webkitRelativePath && f.webkitRelativePath.length > 0
              ? f.webkitRelativePath
              : f.name;
          zip.file(relPath, f);
        });
        const zipBlob = await zip.generateAsync({ type: "blob" });
        fileToUpload = new File([zipBlob], "folder_upload.zip", {
          type: "application/zip",
        });
      }

      const formData = new FormData();
      formData.append("userEmail", authUser.email);
      formData.append("title", projectTitle);
      formData.append("description", projectDesc);
      formData.append("project_type", projectType);
      formData.append("file", fileToUpload);

      const res = await fetch(`${API_BASE}/api/student-records/projects/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "Upload failed.");
        return;
      }

      setProjectFile(null);
      setFolderFiles([]);
      setProjectTitle("");
      setProjectDesc("");
      setProjectType("project");
      loadMyProjects();
    } catch {
      alert("Upload failed.");
    } finally {
      setUploading(false);
    }

    const mentorMatch = (Math.random() * 20 + 80).toFixed(2);
    const startupMatch = (Math.random() * 20 + 70).toFixed(2);
    const investorMatch = (Math.random() * 20 + 60).toFixed(2);

    setPrediction({
      mentor: mentorMatch,
      startup: startupMatch,
      investor: investorMatch,
    });

    alert("Upload successful!");
  };

  return (
    <div>
      <Navbar role="student" />

      <div className="student-shell">
        <aside className="student-sidebar">
          <div className="sidebar-brand">
            <div className="brand-mark">CP</div>
            <div>
              <div className="brand-title">Campus Platform</div>
              <div className="brand-sub">Student Hub</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            <button className="sidebar-link active" onClick={() => navigate("/student")}>
              Home
            </button>
            <button className="sidebar-link" onClick={() => navigate("/ai")}>
              AI Match
            </button>
            <button className="sidebar-link" onClick={() => navigate("/graph")}>
              Graph Analytics
            </button>
            <button className="sidebar-link" onClick={() => navigate("/network")}>
              Network
            </button>
            <button className="sidebar-link" onClick={() => navigate("/student-records")}> 
              Feature Project
            </button>
            <button className="sidebar-link" onClick={() => navigate("/opportunity-search")}>
              Hackathons
            </button>
          </nav>

          <div className="sidebar-card">
            <h4>Profile Quick</h4>
            <p>Keep your skills and bio updated for better matches.</p>
            <button className="sidebar-cta" onClick={() => navigate("/profile")}>
              Edit Profile
            </button>
          </div>
        </aside>

        <main className="student-main">
          <div className="student-topbar">
            <div>
              <h1>Hackathon Page</h1>
              <p>Share projects, get AI-powered matches, and build your innovation profile.</p>
            </div>
            <button className="primary-cta" onClick={() => navigate("/profile")}>
              Complete Profile
            </button>
          </div>

          <section className="student-grid">
            <div className="student-card wide">
              <div className="card-header">
                <h2>Student Improvement</h2>
                <span className="chip">Monthly</span>
              </div>
              <p className="text-muted" style={{ marginTop: 6 }}>
                Monthly performance based on your uploads and achievements.
              </p>
              {performanceData.length === 0 ? (
                <p className="no-prediction">No performance data yet.</p>
              ) : (
                <StudentPerformanceChart data={performanceData} />
              )}
            </div>

            <div className="student-card">
              <div className="card-header">
                <h2>Quick Links</h2>
              </div>
              <div className="link-stack">
                <button className="link-btn" onClick={() => navigate("/ai")}>
                  Open AI Match
                </button>
                <button className="link-btn" onClick={() => navigate("/portfolio")}>
                  Generate AI Portfolio
                </button>
                <button className="link-btn" onClick={() => navigate("/opportunity-search")}>
                  Search Opportunities
                </button>
                <button className="link-btn" onClick={() => navigate("/chat")}>
                  Chat with Mentor
                </button>
              </div>
            </div>

            <div className="student-card wide">
              <div className="card-header">
                <h2>Submit Your Work</h2>
                <span className="chip">Upload</span>
              </div>

              <select
                className="file-input"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
              >
                <option value="project">Project</option>
                <option value="poster">Poster</option>
                <option value="achievement">Achievement</option>
              </select>

              <input
                type="text"
                className="description-input"
                placeholder="Title"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
              />

              <input
                type="file"
                className="file-input"
                accept=".zip,.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  setProjectFile(e.target.files[0]);
                  setFolderFiles([]);
                }}
              />
              <p className="text-muted" style={{ marginTop: 6 }}>
                Or upload a folder (it will be zipped automatically):
              </p>
              <input
                type="file"
                className="file-input"
                webkitdirectory="true"
                directory="true"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setFolderFiles(files);
                  setProjectFile(null);
                }}
              />
              <p className="text-muted" style={{ marginTop: 6 }}>
                Tip: zip folders before uploading.
              </p>

              <textarea
                className="description-input"
                placeholder="Describe your project idea, technology, problem solved, and innovation..."
                value={projectDesc}
                onChange={(e) => setProjectDesc(e.target.value)}
              ></textarea>

              <button className="upload-btn" onClick={handleUpload} disabled={uploading}>
                {uploading ? "Uploading..." : "Upload"}
              </button>
              {uploadNote && (
                <p className="text-muted" style={{ marginTop: 6 }}>
                  {uploadNote}
                </p>
              )}
            </div>

            <div className="student-card">
              <div className="card-header">
                <h2>My Uploads</h2>
                <span className="chip">Latest</span>
              </div>
              {myProjects.length === 0 ? (
                <p className="no-prediction">No uploads yet.</p>
              ) : (
                <div className="prediction-results">
                  {myProjects.slice(0, 5).map((p) => (
                    <div key={p.id} className="prediction-box" style={{ textAlign: "left" }}>
                      <h3>{p.title}</h3>
                      <p style={{ fontSize: "0.85rem" }}>{p.project_type}</p>
                      {p.file_path && (
                        <button
                          className="upload-btn"
                          style={{ marginTop: 8 }}
                          onClick={() =>
                            window.open(`${API_BASE}/uploads/${p.file_path}`, "_blank")
                          }
                        >
                          View / Download
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="student-card wide">
              <div className="card-header">
                <h2>AI Compatibility Prediction</h2>
                <span className="chip">AI</span>
              </div>

              {prediction ? (
                <div className="prediction-results">
                  <div className="prediction-box">
                    <h3>Mentor Match</h3>
                    <p>{prediction.mentor}%</p>
                  </div>

                  <div className="prediction-box">
                    <h3>Startup Match</h3>
                    <p>{prediction.startup}%</p>
                  </div>

                  <div className="prediction-box">
                    <h3>Investor Match</h3>
                    <p>{prediction.investor}%</p>
                  </div>
                </div>
              ) : (
                <p className="no-prediction">
                  Upload a project to see AI predictions.
                </p>
              )}
            </div>

            <div className="student-card">
              <div className="card-header">
                <h2>Suggested Mentors</h2>
              </div>
              <ul className="clean-list">
                <li>AI & ML faculty</li>
                <li>Startup incubation cell</li>
                <li>Alumni founders</li>
              </ul>
            </div>

            <div className="student-card">
              <div className="card-header">
                <h2>Hackathon Reminders</h2>
              </div>
              {notifications.length === 0 ? (
                <p>No reminders yet.</p>
              ) : (
                <ul className="clean-list">
                  {notifications.slice(0, 5).map((n) => (
                    <li key={n.id}>
                      <strong>{n.title}</strong> - {n.message}
                    </li>
                  ))}
                </ul>
              )}
              <button className="link-btn" onClick={() => navigate("/opportunity-search")}>
                Browse All Opportunities
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;
