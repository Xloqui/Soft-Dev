import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useStore } from '../data/storeContext.js';
import { homeFor } from '../lib/routes.js';
import { toast } from '../lib/toast.js';
import PasswordInput from './PasswordInput.jsx';

// The log in form. role="student" (school email) or role="admin" (building staff username).
// Used by the student page (/login) and the staff page (/staff-login).
export default function LoginForm({ role }) {
  const { act } = useStore();
  const navigate = useNavigate();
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

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label htmlFor="login-id">{isStudent ? 'School email' : 'Staff username'}</label>
        <input
          id="login-id"
          name="id"
          type={isStudent ? 'email' : 'text'}
          required
          autoComplete="username"
          placeholder={isStudent ? 'name@cit.edu' : 'e.g. gle'}
        />

        <div className="label-row">
          <label htmlFor="login-pw">Password</label>
          <Link to={isStudent ? '/forgot-password' : '/staff-login/forgot-password'}>Forgot password?</Link>
        </div>
        <PasswordInput id="login-pw" name="pw" required autoComplete="current-password" />

        <button className="btn g wide" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>

      {isStudent && unverified && (
        <p className="sub">
          Didn&apos;t get the email?{' '}
          <button type="button" className="btn l small" onClick={resend}>Send it again</button>
        </p>
      )}
    </>
  );
}
