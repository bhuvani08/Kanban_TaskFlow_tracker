import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BoardProvider } from './context/BoardContext';
import { ThemeProvider } from './context/ThemeContext';
import Login from './pages/Login';
import Register from './pages/Signup';
import Board from './components/Board';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import TaskDetail from './components/TaskDetail';
import Profile from './components/Profile';
import Admin from './components/Admin';
import BoardSettings from './pages/BoardSettings';
import Calendar from './pages/Calendar';
import Timeline from './pages/Timeline';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Main App Component
const AppContent = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="h-screen">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/board" element={<ProtectedRoute><Navbar><Board /></Navbar></ProtectedRoute>} />
          <Route path="/teams" element={<ProtectedRoute><Navbar><Teams /></Navbar></ProtectedRoute>} />
          <Route path="/teams/:teamId" element={<ProtectedRoute><Navbar><TeamDetail /></Navbar></ProtectedRoute>} />
          <Route path="/task/:taskId" element={<ProtectedRoute><Navbar><TaskDetail /></Navbar></ProtectedRoute>} />
          <Route path="/task/:taskId/edit" element={<ProtectedRoute><Navbar><TaskDetail /></Navbar></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Navbar><Profile /></Navbar></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><Navbar><Admin /></Navbar></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><Navbar><Calendar /></Navbar></ProtectedRoute>} />
          <Route path="/timeline" element={<ProtectedRoute><Navbar><Timeline /></Navbar></ProtectedRoute>} />
          <Route path="/board-settings" element={<ProtectedRoute><Navbar><BoardSettings /></Navbar></ProtectedRoute>} />
          <Route path="/" element={<Navigate to="/board" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

// Root App Component with Providers
function App() {
  return (
    <AuthProvider>
      <BoardProvider>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </BoardProvider>
    </AuthProvider>
  );
}

export default App;
