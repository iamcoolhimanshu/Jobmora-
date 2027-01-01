import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import ApplicationsPage from './pages/ApplicationsPage';
import SavedJobsPage from './pages/SavedJobsPage';
import RecommendedJobsPage from './pages/RecommendedJobsPage';
import SkillTestsPage from './pages/SkillTestsPage';
import SkillTestAttemptPage from './pages/SkillTestAttemptPage';
import SkillTestResultPage from './pages/SkillTestResultPage';
import CertificatePage from './pages/CertificatePage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';
import MockInterviewSetupPage from './pages/MockInterviewSetupPage';
import MockInterviewSessionPage from './pages/MockInterviewSessionPage';
import MockInterviewResultPage from './pages/MockInterviewResultPage';
import VideoInterviewsPage from './pages/VideoInterviewsPage';
import VideoInterviewStudioPage from './pages/VideoInterviewStudioPage';
import LiveInterviewRoomPage from './pages/LiveInterviewRoomPage';
import ChatPage from './pages/ChatPage';
import RecruiterKanbanPage from './pages/RecruiterKanbanPage';
import SeekerAnalyticsPage from './pages/SeekerAnalyticsPage';
import RecruiterDashboardPage from './pages/RecruiterDashboardPage';
import PostEditJobPage from './pages/PostEditJobPage';
import JobApplicantsPage from './pages/JobApplicantsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

function AppShell() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const isLandingPage = location.pathname === '/';
  const isStandaloneShell =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col jm-pastel-canvas text-slate-900 dark:text-slate-100 transition-colors">
      {!isStandaloneShell && <Navbar />}
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/certificates/:code" element={<CertificatePage />} />

          {/* Authenticated Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Job Seeker Routes */}
          <Route
            path="/applications"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <ApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SavedJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommended"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <RecommendedJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/skills"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SkillTestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/skills/test/:attemptId"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SkillTestAttemptPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/skills/result/:attemptId"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SkillTestResultPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <ResumeAnalyzerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/mock"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <MockInterviewSetupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/mock/:id"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <MockInterviewSessionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/mock/:id/result"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <MockInterviewResultPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interviews"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER', 'RECRUITER']}>
                <VideoInterviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/video-interviews/:id"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER', 'RECRUITER']}>
                <VideoInterviewStudioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/live/:roomCode"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER', 'RECRUITER']}>
                <LiveInterviewRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER', 'RECRUITER']}>
                <ChatPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SeekerAnalyticsPage />
              </ProtectedRoute>
            }
          />

          {/* Recruiter Routes */}
          <Route
            path="/recruiter"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <RecruiterDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs/new"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <PostEditJobPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <PostEditJobPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs/:id/applicants"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <JobApplicantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs/:id/board"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <RecruiterKanbanPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* 404 Catch-All */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {isLandingPage && <Footer />}
    </div>
  );
}

function ThemedToaster() {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style: isDark
          ? {
              borderRadius: '14px',
              background: '#0F172A',
              color: '#F8FAFC',
              border: '1px solid #1E293B',
              fontSize: '13px',
              fontWeight: 500,
            }
          : {
              borderRadius: '14px',
              background: '#FFFFFF',
              color: '#0F172A',
              border: '1px solid #E2E8F0',
              boxShadow: '0 12px 30px -8px rgba(15, 23, 42, 0.12)',
              fontSize: '13px',
              fontWeight: 500,
            },
      }}
    />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
          <ThemedToaster />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
