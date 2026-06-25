import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BrowseQuizzesPage from './pages/BrowseQuizzesPage';
import TakeQuizPage from './pages/TakeQuizPage';
import ResultsPage from './pages/ResultsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AdminQuizListPage from './pages/AdminQuizListPage';
import AdminQuizFormPage from './pages/AdminQuizFormPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/" element={<BrowseQuizzesPage />} />
        <Route path="/quizzes/:quizId/take" element={<TakeQuizPage />} />
        <Route path="/attempts/:attemptId/results" element={<ResultsPage />} />
        <Route path="/quizzes/:quizId/leaderboard" element={<LeaderboardPage />} />

        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminQuizListPage />} />
          <Route path="/admin/quizzes/new" element={<AdminQuizFormPage />} />
          <Route path="/admin/quizzes/:quizId/edit" element={<AdminQuizFormPage />} />
        </Route>
      </Route>

      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
