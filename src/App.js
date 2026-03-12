import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import MentorDashboard from "./pages/MentorDashboard";
import AlumniDashboard from "./pages/AlumniDashboard";
import AIMatch from "./pages/AIMatch";
import PublicProfile from "./pages/PublicProfile";
import Network from "./pages/Network";
import Graph from "./pages/Graph";
import Chat from "./pages/Chat";
import ProfilePage from "./components/ProfilePage";
import PortfolioGenerator from "./pages/PortfolioGenerator";
import StudentRecords from "./pages/StudentRecords";
import OpportunitySearch from "./pages/OpportunitySearch";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard/></ProtectedRoute>} />
          <Route path="/student" element={<ProtectedRoute role="student"><StudentDashboard/></ProtectedRoute>} />
          <Route path="/mentor" element={<ProtectedRoute role="mentor"><MentorDashboard/></ProtectedRoute>} />
          <Route path="/alumni" element={<ProtectedRoute role="alumni"><AlumniDashboard/></ProtectedRoute>} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/portfolio" element={<PortfolioGenerator />} />
          <Route path="/portfolio-generator" element={<PortfolioGenerator role="admin"/>}/>
          <Route path="/portfolio-generator"element={<PortfolioGenerator role="mentor" />}/>
          <Route path="/portfolio-generator"element={<PortfolioGenerator role="alumni" />}/>
          <Route path="/ai" element={<AIMatch />} />
          <Route path="/graph" element={<Graph />} />
          <Route path="/network" element={<ProtectedRoute><Network /></ProtectedRoute>} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/profile/:id" element={<PublicProfile />} />
          <Route path="/student-records/:id" element={<ProtectedRoute><StudentRecords/></ProtectedRoute>} />
          <Route path="/opportunity-search" element={<ProtectedRoute><OpportunitySearch/></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;