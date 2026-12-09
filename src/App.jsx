import { Navigate, Route, Routes } from 'react-router';
import RequireRole from './components/RequireRole.jsx';
import Toaster from './components/Toaster.jsx';
import { SEAL } from './data/constants.js';
import { useStore } from './data/storeContext.js';
import AdminLayout from './layouts/AdminLayout.jsx';
import StudentLayout from './layouts/StudentLayout.jsx';
import { homeFor } from './lib/routes.js';
import Account from './pages/admin/Account.jsx';
import Claims from './pages/admin/Claims.jsx';
import FoundItems from './pages/admin/FoundItems.jsx';
import Returns from './pages/admin/Returns.jsx';
import StudentRequests from './pages/admin/StudentRequests.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';
import StaffLogin from './pages/auth/StaffLogin.jsx';
import NotFound from './pages/NotFound.jsx';
import MyReports from './pages/student/MyReports.jsx';
import Profile from './pages/student/Profile.jsx';
import ReportLostItem from './pages/student/ReportLostItem.jsx';


// Which URL shows which page.
export default function App() {
  const { session, ready, configured } = useStore();
  const home = session ? homeFor(session.role) : '/login';

  if (!configured || !ready) {
    return (
      <div className="splash">
        {configured
          ? (
            <>
              <img className="splash-seal" src={SEAL} alt="" />
              <p className="sub" role="status">Loading…</p>
            </>
          )
          : (
            <div className="empty">
              The app isn&apos;t connected to the database yet. Create a <b>.env.local</b> file with
              VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see docs/SUPABASE_SETUP.md, step 7),
              then restart <b>npm run dev</b>.
            </div>
          )}
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/login" element={session ? <Navigate to={home} replace /> : <Login />} />
        <Route path="/staff-login" element={session ? <Navigate to={home} replace /> : <StaffLogin />} />
        <Route path="/register" element={session ? <Navigate to={home} replace /> : <Register />} />
        <Route path="/forgot-password" element={session ? <Navigate to={home} replace /> : <ForgotPassword />} />
        <Route
          path="/staff-login/forgot-password"
          element={session ? <Navigate to={home} replace /> : <ForgotPassword role="admin" />}
        />
        {/* Opened from the reset email. Works while logged in, because the link itself logs you in. */}
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/student"
          element={<RequireRole role="student"><StudentLayout /></RequireRole>}
        >
          <Route index element={<Navigate to="report" replace />} />
          <Route path="report" element={<ReportLostItem />} />
          <Route path="reports" element={<MyReports />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route
          path="/admin"
          element={<RequireRole role="admin"><AdminLayout /></RequireRole>}
        >
          <Route index element={<Navigate to="found" replace />} />
          <Route path="found" element={<FoundItems />} />
          <Route path="requests" element={<StudentRequests />} />
          <Route path="claims" element={<Claims />} />
          <Route path="returns" element={<Returns />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </>
  );
}
