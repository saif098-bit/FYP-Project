import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards'
import DashboardPage from './pages/DashboardPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HistoryPage from './pages/HistoryPage'
import LearnerProgressPage from './pages/LearnerProgressPage'
import ProductNotice from './pages/ProductNotice'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'
import StoriesPage from './pages/StoriesPage'
import StoryExperiencePage from './pages/StoryExperiencePage'
import StoryFormPage from './pages/StoryFormPage'
import VerifyEmailPage from './pages/VerifyEmailPage'

const AdminPortal = lazy(() => import('./admin/AdminPortal'))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<ProductNotice privacy />} />
      <Route path="/terms" element={<ProductNotice privacy={false} />} />
      <Route path="/admin/*" element={<Suspense fallback={<div className="splash" role="status">Loading administration…</div>}><AdminPortal /></Suspense>} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/stories" element={<StoriesPage />} />
          <Route path="/progress" element={<LearnerProgressPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/stories/new" element={<StoryFormPage key="new" />} />
          <Route path="/stories/:storyId/learn" element={<StoryExperiencePage />} />
          <Route path="/stories/:storyId/edit" element={<StoryFormPage key="edit" />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
