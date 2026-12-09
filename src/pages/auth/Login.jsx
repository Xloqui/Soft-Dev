import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import AuthLayout from '../../components/AuthLayout.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';
import { useStore } from '../../data/storeContext.js';
import { homeFor } from '../../lib/routes.js';
import { toast } from '../../lib/toast.js';

export default function Login() {
  const { act } = useStore();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState('');
  const isStudent = role === 'student';

  async function handleSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    const result = await act.login({ role, ...form });
    setBusy(false);

    if (!result.ok) {
      setUnverified(result.unverified ? form.id : '');
      toast(result.error);
      return;
    }

    if (result.waiting) toast(`${result.waiting} student request${result.waiting > 1 ? 's' : ''} waiting for review`);
    navigate(homeFor(role));
  }

  async function resend() {
    const result = await act.resendVerification(unverified);
    toast(result.ok ? `Verification email sent again to ${unverified}` : result.error);
  }

  function pickRole(next) {
    setRole(next);
    setUnverified('');
  }

  return (
    <AuthLayout>
      <h2>Log in</h2>

      <div className="switch" role="group" aria-label="Account type">
        {[['student', 'Student'], ['admin', 'Building staff']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={role === value} onClick={() => pickRole(value)}>
            {role === value && (
              <motion.span
                layoutId="role-highlight"
                className="switch-highlight"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* key={role} resets the form when switching tabs */}
      <form key={role} onSubmit={handleSubmit}>
        <label htmlFor="login-id">{isStudent ? 'School email' : 'Staff username'}</label>
        <input
          id="login-id"
          name="id"
          type={isStudent ? 'email' : 'text'}
          required
          autoComplete="username"
          placeholder={isStudent ? 'name@cit.edu' : 'e.g. gle'}
        />

        <label htmlFor="login-pw">Password</label>
        <PasswordInput id="login-pw" name="pw" required autoComplete="current-password" />

        <button className="btn g wide" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>

      {isStudent && unverified && (
        <p className="sub">
          Didn&apos;t get the email?{' '}
          <button type="button" className="btn l small" onClick={resend}>Send it again</button>
        </p>
      )}

      <p className="sub">
        {isStudent
          ? <>No account yet? <Link to="/register">Create one</Link></>
          : <>For lost and found office staff only. Ask your office for the building account.</>}
      </p>
    </AuthLayout>
  );
}
