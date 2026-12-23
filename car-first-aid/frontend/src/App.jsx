import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { ToastContainer } from 'react-toastify';
import ErrorBoundary from "./components/ErrorBoundary";
import Layout from "./components/Layout";
import LoadingSpinner from "./components/LoadingSpinner";
import Home from "./pages/Home";
import Diagnose from "./pages/Diagnose";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Marketplace from "./pages/Marketplace";
import DiagnosisHistory from "./pages/DiagnosisHistory";
import Account from "./pages/Account";

// Loaded on demand because of the map library
const Mechanics = lazy(() => import("./pages/Mechanics"));

// Separate component for protected routes
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  return user ? children : <Navigate to="/login" />;
};

// Separate component for the app content to use hooks properly
const AppContent = () => {
  const { theme } = useTheme();
  
  return (
    <ErrorBoundary>
      <Layout>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/diagnose" element={<Diagnose />} />
            <Route path="/mechanics" element={<Mechanics />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route 
              path="/account" 
              element={
                <PrivateRoute>
                  <Account />
                </PrivateRoute>
              } 
            />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route 
              path="/diagnosis-history" 
              element={
                <PrivateRoute>
                  <DiagnosisHistory />
                </PrivateRoute>
              } 
            />
            <Route path="/ai-diagnosis" element={<Navigate to="/diagnose" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
      <ToastContainer position="bottom-right" theme={theme} />
    </ErrorBoundary>
  );
};

// Main App component
const App = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
      <ThemeProvider>
          <AppContent />
        </ThemeProvider>
        </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
