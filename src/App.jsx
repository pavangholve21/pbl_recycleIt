import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";

import Header from "./components/common/Header";

// Public pages
import HomePage    from "./pages/HomePage";
import Login       from "./components/auth/Login";
import Register    from "./components/auth/Register";
import AwarenessPage from "./pages/AwarenessPage";
import ContactUs   from "./pages/ContactUs";

// Protected pages
import ProtectedRoute  from "./components/common/ProtectedRoute";
import RequestPage     from "./pages/RequestPage";
import DashboardRouter from "./pages/DashboardRouter";
import ProfilePage     from "./pages/dashboard/ProfilePage";

function App() {
  const { currentUser, collectorSession } = useAuth();
  const isLoggedIn = !!(currentUser || collectorSession);

  return (
    <BrowserRouter>
      <Toaster position="top-center" toastOptions={{ duration: 4000 }} />

      <Routes>

        {/* PUBLIC ROUTES WITH HEADER */}
        <Route path="/" element={<><Header /><HomePage /></>} />
        <Route path="/awareness" element={<><Header /><AwarenessPage /></>} />
        <Route path="/contact"   element={<><Header /><ContactUs /></>} />

        {/* Login — full screen, no header */}
        <Route
          path="/login"
          element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <Login />}
        />

        {/* Register — with header */}
        <Route path="/register" element={<><Header /><Register /></>} />

        {/* PROTECTED ROUTES (NO HEADER) */}
        <Route
          path="/request"
          element={<ProtectedRoute><RequestPage /></ProtectedRoute>}
        />
        <Route
          path="/profile"
          element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/*"
          element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>}
        />

        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center text-gray-600">
            <div className="text-center">
              <p className="text-6xl font-bold text-gray-200 mb-2">404</p>
              <p className="font-semibold">Page Not Found</p>
            </div>
          </div>
        } />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
