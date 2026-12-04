import { Navigate, Route, Routes } from 'react-router';
import RequireRole from './components/RequireRole.jsx';
import Toaster from './components/Toaster.jsx';
import { useStore } from './data/storeContext.js';
import AdminLayout from './layouts/AdminLayout.jsx';
import StudentLayout from './layouts/StudentLayout.jsx';
import { homeFor } from './lib/routes.js';
import Account from './pages/admin/Account.jsx';
import Claims from './pages/admin/Claims.jsx';
import FoundItems from './pages/admin/FoundItems.jsx';
import Returns from './pages/admin/Returns.jsx';
import StudentRequests from './pages/admin/StudentRequests.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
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
      <div className="book">
        <div className="binder" aria-hidden="true" />
        <main className="paper">
          {configured
            ? <p className="sub">Loading…</p>
            : (
              <div className="empty">
                The app isn&apos;t connected to the database yet. Create a <b>.env.local</b> file with
                VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see docs/SUPABASE_SETUP.md, step 7),
                then restart <b>npm run dev</b>.
              </div>
            )}
        </main>
      </div>
    );
  }

  return (
    <div className="book">
      <div className="binder" aria-hidden="true" />
      <main className="paper">
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          <Route path="/login" element={session ? <Navigate to={home} replace /> : <Login />} />
          <Route path="/register" element={session ? <Navigate to={home} replace /> : <Register />} />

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
      </main>
      <div className="tabs" aria-hidden="true">
        <div className="tab s" />
        <div className="tab a" />
      </div>
      <Toaster />
    </div>
  );
}
