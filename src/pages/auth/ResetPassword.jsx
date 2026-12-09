import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import AuthLayout from '../../components/AuthLayout.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';
import { useStore } from '../../data/storeContext.js';
import { homeFor } from '../../lib/routes.js';
import { toast } from '../../lib/toast.js';

// Step 2 of resetting a password. The link in the reset email opens this page and logs the
// user in, so they can choose a new password without the old one.
export default function ResetPassword() {
  const { session, act, reset } = useStore();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const result = await act.setNewPassword(Object.fromEntries(new FormData(e.target)));
    setBusy(false);

    if (!result.ok) {
      toast(result.error);
      return;
    }
    reset.done();
    toast('Password changed. You are logged in.');
    navigate(homeFor(session.role));
  }

  // The link was expired or already used, or this page was opened without a link.
  if (reset.linkError || !session) {
    return (
      <AuthLayout>
        <h2>This link doesn&apos;t work anymore</h2>
        <p className="sub">
          Reset links work once and expire after an hour. Ask for a new one and use the newest email.
        </p>
        <div className="row">
          <Link className="btn g" to="/forgot-password">Send a new link</Link>
          <Link className="btn l" to="/staff-login/forgot-password">I&apos;m building staff</Link>
        </div>
      </AuthLayout>
    );
  }

  // Already logged in normally: the password is changed from the profile / account page instead.
  if (!reset.active) {
    const accountPage = session.role === 'admin' ? '/admin/account' : '/student/profile';
    return (
      <AuthLayout>
        <h2>You&apos;re already logged in</h2>
        <p className="sub">To change your password, go to your account page and use Change password.</p>
        <Link className="btn g" to={accountPage}>Go to my account</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2>Choose a new password</h2>
      <p className="sub">
        For <b>{session.role === 'admin' ? session.name : session.email}</b>.
        {session.role === 'admin' && ' Everyone at this office shares the account, so tell them the new password.'}
      </p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="reset-pw">New password</label>
        <PasswordInput id="reset-pw" name="pw" required minLength={6} autoComplete="new-password" />

        <label htmlFor="reset-confirm">Confirm new password</label>
        <PasswordInput id="reset-confirm" name="confirm" required autoComplete="new-password" />

        <p className="sub">At least 6 characters.</p>
        <button className="btn g wide" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form>
    </AuthLayout>
  );
}
