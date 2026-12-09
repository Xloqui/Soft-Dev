import AuthLayout from '../../components/AuthLayout.jsx';
import LoginForm from '../../components/LoginForm.jsx';
import { STAFF_HERO } from '../../data/constants.js';

// Building staff log in (GLE, NGE, ACAD and the CIT-U main office). Students use /login.
export default function StaffLogin() {
  return (
    <AuthLayout {...STAFF_HERO}>
      <h2>Staff log in</h2>
      <LoginForm role="admin" />
      <p className="sub">Each building has one shared account. Ask your office for the username and password.</p>
    </AuthLayout>
  );
}
