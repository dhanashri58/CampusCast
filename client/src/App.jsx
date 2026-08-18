import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import CreateAlert from './pages/admin/CreateAlert';
import AlertHistory from './pages/admin/AlertHistory';
import AlertDetails from './pages/admin/AlertDetails';
import UsersPage from './pages/admin/UsersPage';
import ConnectionsPage from './pages/admin/ConnectionsPage';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentActiveAlerts from './pages/student/StudentActiveAlerts';
import StudentAlertHistory from './pages/student/StudentAlertHistory';
import StudentProfile from './pages/student/StudentProfile';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <SocketProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Admin routes */}
            <Route path="/admin" element={
              <ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>
            } />
            <Route path="/admin/create-alert" element={
              <ProtectedRoute role="ADMIN"><CreateAlert /></ProtectedRoute>
            } />
            <Route path="/admin/alerts" element={
              <ProtectedRoute role="ADMIN"><AlertHistory /></ProtectedRoute>
            } />
            <Route path="/admin/alerts/:id" element={
              <ProtectedRoute role="ADMIN"><AlertDetails /></ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute role="ADMIN"><UsersPage /></ProtectedRoute>
            } />
            <Route path="/admin/connections" element={
              <ProtectedRoute role="ADMIN"><ConnectionsPage /></ProtectedRoute>
            } />

            {/* Student routes */}
            <Route path="/student" element={
              <ProtectedRoute role="STUDENT"><StudentDashboard /></ProtectedRoute>
            } />
            <Route path="/student/active-alerts" element={
              <ProtectedRoute role="STUDENT"><StudentActiveAlerts /></ProtectedRoute>
            } />
            <Route path="/student/history" element={
              <ProtectedRoute role="STUDENT"><StudentAlertHistory /></ProtectedRoute>
            } />
            <Route path="/student/profile" element={
              <ProtectedRoute role="STUDENT"><StudentProfile /></ProtectedRoute>
            } />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </SocketProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
