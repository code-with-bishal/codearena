import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { analyticsApi } from './api/analyticsApi';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Home from './pages/Home';
import Problems from './pages/Problems';
import PracticeRoom from './pages/PracticeRoom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Lobby from './pages/Lobby';
import DuelRoom from './pages/DuelRoom';
import Result from './pages/Result';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import PrivacyPolicy from './pages/PrivacyPolicy';

export default function App() {
  useEffect(() => {
    try {
      const VISITOR_KEY = 'codearena_visitor_id';
      const SESSION_KEY = 'codearena_visited_session';
      if (sessionStorage.getItem(SESSION_KEY)) return;

      let visitorId = localStorage.getItem(VISITOR_KEY);
      if (!visitorId) {
        visitorId =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(VISITOR_KEY, visitorId);
      }

      sessionStorage.setItem(SESSION_KEY, '1');
      analyticsApi.recordVisit(visitorId).catch(() => {});
    } catch {
      // Ignore storage/network errors for analytics
    }
  }, []);

  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <SocketProvider>
            <div className="min-h-screen bg-bg-base pb-16 text-ink-primary md:pb-0">
              <Navbar />
              <main>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/problems" element={<Problems />} />
                  <Route path="/practice/:id" element={<PracticeRoom />} />
                  <Route path="/login" element={<Auth defaultMode="login" />} />
                  <Route path="/register" element={<Auth defaultMode="register" />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/privacy" element={<PrivacyPolicy />} />

                  <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/lobby/:code" element={<Lobby />} />
                    <Route path="/duel/:code" element={<DuelRoom />} />
                    <Route path="/result/:code" element={<Result />} />
                    <Route path="/profile/:id" element={<Profile />} />
                  </Route>

                  <Route element={<AdminRoute />}>
                    <Route path="/admin" element={<Admin />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </SocketProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
