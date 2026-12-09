import { Link } from 'react-router';
import AuthLayout from '../../components/AuthLayout.jsx';
import LoginForm from '../../components/LoginForm.jsx';

// Student log in. Building staff log in at /staff-login.
export default function Login() {
  return (
    <AuthLayout>
      <h2>Log in</h2>
      <LoginForm role="student" />
      <p className="sub">
        No account yet? <Link to="/register">Create one</Link>
      </p>
    </AuthLayout>
  );
}
