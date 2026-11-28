import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import Navbar from './components/common/Navbar.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import MarketplacePage from './pages/MarketplacePage.jsx';
import CreateProjectPage from './pages/CreateProjectPage.jsx';
import EditProjectPage from './pages/EditProjectPage.jsx';
import MyProjectsPage from './pages/MyProjectsPage.jsx';
import MyProposalsPage from './pages/MyProposalsPage.jsx';
import ProjectDetailsPage from './pages/ProjectDetailsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <SocketProvider>
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
              <Navbar />
              <ToastContainer />
              <main className="flex-grow">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/marketplace" element={<MarketplacePage />} />

                  {/* Role-Aware Main Dashboard */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['CLIENT', 'FREELANCER']}>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Project Management (Client Protected) */}
                  <Route
                    path="/create-project"
                    element={
                      <ProtectedRoute allowedRoles={['CLIENT']}>
                        <CreateProjectPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/edit-project/:id"
                    element={
                      <ProtectedRoute allowedRoles={['CLIENT']}>
                        <EditProjectPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-projects"
                    element={
                      <ProtectedRoute allowedRoles={['CLIENT']}>
                        <MyProjectsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-proposals"
                    element={
                      <ProtectedRoute allowedRoles={['FREELANCER']}>
                        <MyProposalsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Notifications (Authenticated User) */}
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute allowedRoles={['CLIENT', 'FREELANCER']}>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Public / Detail Route */}
                  <Route path="/projects/:id" element={<ProjectDetailsPage />} />

                  {/* 404 Route */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </main>
              <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
                <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700">SkillBridge &copy; 2026. All rights reserved.</span>
                  <span>Full-Stack Freelance Project Marketplace Architecture</span>
                </div>
              </footer>
            </div>
          </SocketProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
