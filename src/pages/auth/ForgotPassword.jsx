import { useState } from 'react';
import { Link } from 'react-router';
import AuthLayout from '../../components/AuthLayout.jsx';
import Icon from '../../components/Icon.jsx';
import { STAFF_HERO } from '../../data/constants.js';
import { useStore } from '../../data/storeContext.js';
import { toast } from '../../lib/toast.js';

// Step 1 of resetting a password: ask for the email (students) or username (staff)
// and email a reset link. Step 2 is /reset-password, where the link opens.
export default function ForgotPassword({ role = 'student' }) {
  const { act } = useStore();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const isStudent = role === 'student';
  const loginPage = isStudent ? '/login' : '/staff-login';

  async function handleSubmit(e) {
    e.preventDefault();
    const id = String(new FormData(e.target).get('id') || '');
    setBusy(true);
    const result = await act.requestPasswordReset({ role: isStudent ? 'student' : 'admin', id });
    setBusy(false);

    if (!result.ok) {
      toast(result.error);
      return;
    }
    setSent(id.trim());
  }

  return (
    <AuthLayout {...(isStudent ? {} : STAFF_HERO)}>
      <h2>{sent ? 'Check your email' : 'Reset your password'}</h2>

      {sent ? (
        <div className="note">
          <Icon name="mail" size={18} />{' '}
          {isStudent
            ? <>If <b>{sent}</b> has an account, we sent it a link to choose a new password.</>
            : <>We sent a reset link for <b>{sent}</b> to the email that manages the staff accounts. Ask the person who manages it to open the link.</>}
          {' '}The link works once and expires after an hour. Check the spam folder if you don&apos;t see it.
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <p className="sub">
            {isStudent
              ? 'Enter your school email and we’ll send you a link to choose a new password.'
              : 'Enter your building’s staff username. The reset link goes to the email that manages the staff accounts.'}
          </p>
          <label htmlFor="forgot-id">{isStudent ? 'School email' : 'Staff username'}</label>
          <input
            id="forgot-id"
            name="id"
            type={isStudent ? 'email' : 'text'}
            required
            autoComplete="username"
            placeholder={isStudent ? 'name@cit.edu' : 'e.g. gle'}
          />
          <button className="btn g wide" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}

      <p className="sub">
        Remembered it? <Link to={loginPage}>Back to log in</Link>
      </p>
    </AuthLayout>
  );
}
