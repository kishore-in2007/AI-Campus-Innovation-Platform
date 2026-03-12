import { useState } from "react";
import Navbar from "../components/Navbar";
import "../App.css";

function PortfolioGenerator({ role }) {

  const [idea, setIdea] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [useProfileData, setUseProfileData] = useState(true);
  const [linkedinText, setLinkedinText] = useState("");
  const [linkedinResult, setLinkedinResult] = useState("");
  const [linkedinLoading, setLinkedinLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imageResult, setImageResult] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [provider, setProvider] = useState("ollama");

  const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
  const authUser = JSON.parse(localStorage.getItem("authUser") || "null");

  const generatePortfolio = async () => {

    setLoading(true);
    setResult("");
    setError(null);

    try {
      let profile = null;
      let achievements = [];
      let projects = [];
      if (useProfileData && authUser?.id && authUser?.email) {
        const [profileRes, recordsRes] = await Promise.all([
          fetch(`${API_BASE}/api/auth/profile`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
            },
          }),
          fetch(`${API_BASE}/api/student-records/student/${authUser.id}/records`),
        ]);
        profile = profileRes.ok ? await profileRes.json() : null;
        const records = recordsRes.ok ? await recordsRes.json() : null;
        achievements = records?.achievements || [];
        projects = records?.projects || [];
      }

      const response = await fetch(`${API_BASE}/api/portfolio/generate-portfolio`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          idea,
          role,
          profile,
          achievements,
          projects,
          linkedin_text: linkedinText || null,
          provider,
        })
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }

      const data = await response.json();
      setResult(data.portfolio);
    } catch (err) {
      console.error(err);
      setError("Unable to generate portfolio right now. Please check that the backend (port 5000) and Ollama are running.");
    } finally {
      setLoading(false);
    }
  };

  const analyzeLinkedin = async () => {
    setLinkedinLoading(true);
    setLinkedinResult("");
    try {
      const response = await fetch(`${API_BASE}/api/portfolio/analyze-linkedin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: linkedinText, provider }),
      });
      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }
      const data = await response.json();
      setLinkedinResult(data.analysis || "");
    } catch (err) {
      console.error(err);
      setLinkedinResult("Unable to analyze LinkedIn text right now.");
    } finally {
      setLinkedinLoading(false);
    }
  };

  const analyzeImage = async () => {
    if (!imageFile) return;
    setImageLoading(true);
    setImageResult("");
    try {
      const reader = new FileReader();
      const base64 = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(imageFile);
      });
      const response = await fetch(`${API_BASE}/api/portfolio/analyze-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: base64, provider }),
      });
      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }
      const data = await response.json();
      setImageResult(data.analysis || "");
    } catch (err) {
      console.error(err);
      setImageResult("Unable to analyze image right now.");
    } finally {
      setImageLoading(false);
    }
  };

  const downloadPortfolio = () => {

    const element = document.createElement("a");

    const file = new Blob([result], {
      type: "text/html"
    });

    element.href = URL.createObjectURL(file);
    element.download = "portfolio.html";

    document.body.appendChild(element);
    element.click();
  };

  return (
    <div>

      <Navbar role={role} />

      <div className="portfolio-container">

        <h2>🚀 AI Portfolio Generator</h2>

        <textarea
          placeholder="Describe yourself, skills, projects..."
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          className="portfolio-textarea"
        />

        <label style={{ display: "block", marginTop: 10 }}>
          AI Provider:{" "}
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            style={{ marginLeft: 8 }}
          >
            <option value="ollama">Ollama (Local)</option>
            <option value="gemini">Gemini (Cloud)</option>
          </select>
        </label>

        <label style={{ display: "block", marginTop: 10 }}>
          <input
            type="checkbox"
            checked={useProfileData}
            onChange={(e) => setUseProfileData(e.target.checked)}
          />{" "}
          Use my profile, achievements and projects
        </label>

        <button
          className="generate-btn"
          onClick={generatePortfolio}
          disabled={loading || !idea.trim()}
        >
          {loading ? "Generating..." : "Generate Portfolio"}
        </button>

        {error && (
          <p className="text-error" style={{ marginTop: "12px" }}>
            {error}
          </p>
        )}

        {result && (
          <>
            <button
              className="download-btn"
              onClick={downloadPortfolio}
            >
              Download HTML
            </button>

            <div className="preview-container">

              <h3>Live Portfolio Preview</h3>

              <iframe
                srcDoc={result}
                title="preview"
                className="portfolio-preview"
              />

            </div>
          </>
        )}

        <div style={{ marginTop: 30 }}>
          <h3>LinkedIn Text Analysis (Gemini)</h3>
          <textarea
            placeholder="Paste LinkedIn profile text or summary..."
            value={linkedinText}
            onChange={(e) => setLinkedinText(e.target.value)}
            className="portfolio-textarea"
          />
          <button
            className="generate-btn"
            onClick={analyzeLinkedin}
            disabled={linkedinLoading || !linkedinText.trim() || provider !== "gemini"}
          >
            {linkedinLoading ? "Analyzing..." : "Analyze LinkedIn"}
          </button>
          {provider !== "gemini" && (
            <p className="text-muted" style={{ marginTop: 8 }}>
              LinkedIn analysis is available only with Gemini.
            </p>
          )}
          {linkedinResult && (
            <pre className="portfolio-preview" style={{ marginTop: 12 }}>
              {linkedinResult}
            </pre>
          )}
        </div>

        <div style={{ marginTop: 30 }}>
          <h3>Image Analysis (Gemini)</h3>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files[0])}
          />
          <button
            className="generate-btn"
            onClick={analyzeImage}
            disabled={imageLoading || !imageFile || provider !== "gemini"}
            style={{ marginLeft: 10 }}
          >
            {imageLoading ? "Analyzing..." : "Analyze Image"}
          </button>
          {provider !== "gemini" && (
            <p className="text-muted" style={{ marginTop: 8 }}>
              Image analysis is available only with Gemini.
            </p>
          )}
          {imageResult && (
            <pre className="portfolio-preview" style={{ marginTop: 12 }}>
              {imageResult}
            </pre>
          )}
        </div>

      </div>

    </div>
  );
}

export default PortfolioGenerator;
