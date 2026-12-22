
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/useAuth";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Gift from "./pages/Gift";

// Protect pages that require authentication
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page-loading">Loading Thee Gift...</div>;
  }

  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

// Redirect authenticated users away from authentication pages
function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page-loading">Loading Thee Gift...</div>;
  }

  return user ? <Navigate to="/dashboard" replace /> : <Auth />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication */}
        <Route path="/login" element={<PublicRoute />} />
        <Route path="/signup" element={<PublicRoute />} />

        {/* Public sender page - no login required */}
        <Route path="/gift/:token" element={<Gift />} />

        {/* Recipient dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Default route */}
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
