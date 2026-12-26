import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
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
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Marketplace from "./pages/Marketplace";
import DiagnosisHistory from "./pages/DiagnosisHistory";
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import DeleteAccountInfo from "./pages/DeleteAccountInfo";

// Loaded on demand because of the map library
const Mechanics = lazy(() => import("./pages/Mechanics"));

// Separate component for protected routes
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
};

// Login and register: once logged in, continue to the page that asked for it
const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner />;
  }

  return user ? <Navigate to={location.state?.from || '/'} replace /> : children;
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
            <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
            <Route 
              path="/account" 
              element={
                <PrivateRoute>
                  <Account />
                </PrivateRoute>
              } 
            />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/delete-account" element={<DeleteAccountInfo />} />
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
