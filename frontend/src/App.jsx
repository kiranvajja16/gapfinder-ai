
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import Topics from "./pages/Topics";
import TopicCoverage from "./pages/TopicCoverage";
import Quiz from "./pages/Quiz";
import QuizResults from "./pages/QuizResults";
import KnowledgeGaps from "./pages/KnowledgeGaps";
import RevisionPlanner from "./pages/RevisionPlanner";
import StudyAssistant from "./pages/StudyAssistant";
import Profile from "./pages/Profile";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const protectedPage = (Page) => (
    <ProtectedRoute>
      <Page />
    </ProtectedRoute>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={protectedPage(Dashboard)} />
        <Route path="/documents" element={protectedPage(Documents)} />
        <Route path="/topics" element={protectedPage(Topics)} />
        <Route path="/topic-coverage" element={protectedPage(TopicCoverage)} />
        <Route path="/quiz" element={protectedPage(Quiz)} />
        <Route path="/quiz-results" element={protectedPage(QuizResults)} />
        <Route path="/knowledge-gaps" element={protectedPage(KnowledgeGaps)} />
        <Route path="/revision-planner" element={protectedPage(RevisionPlanner)} />
        <Route path="/study-assistant" element={protectedPage(StudyAssistant)} />
        <Route path="/profile" element={protectedPage(Profile)} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
