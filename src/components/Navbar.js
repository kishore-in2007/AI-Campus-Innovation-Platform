import { Link } from "react-router-dom";

function Navbar({ role }) {
  return (
    <header className="navbar navbar-linkedin">
      <div className="navbar-left">
        <Link to={role ? `/${role}` : "/"} className="navbar-logo">
          <span className="navbar-logo-icon">AI</span>
          <span className="navbar-logo-text">Campus Network</span>
        </Link>
      </div>

      <div className="navbar-center">
        <div className="navbar-search">
          <span className="navbar-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search people, projects, skills"
          />
        </div>
      </div>

      <nav className="navbar-right">
        {role === "student" && <Link to="/student">Home</Link>}
        {role === "mentor" && <Link to="/mentor">Home</Link>}
        {role === "alumni" && <Link to="/alumni">Home</Link>}
        {role === "admin" && <Link to="/admin">Admin</Link>}

        <Link to="/network">Network</Link>
        <Link to="/ai">AI Match</Link>
        <Link to="/graph">Analytics</Link>
        <Link to="/chat">Messages</Link>
        <Link to="/profile" className="navbar-profile-pill">
          <span className="navbar-avatar">U</span>
          <span className="navbar-profile-text">Me</span>
        </Link>
      </nav>
    </header>
  );
}

export default Navbar;