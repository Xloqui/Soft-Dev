import { useState } from 'react';
import { Link } from 'react-router';
import Brand from '../../components/Brand.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';
import { WILD } from '../../data/constants.js';
import { useStore } from '../../data/storeContext.js';
import { toast } from '../../lib/toast.js';

// Student sign-up. Only CIT-U school emails are accepted, and the student must click
// the verification link Supabase emails them before they can log in.
export default function Register() {
  const { act } = useStore();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    const result = await act.register(form);
    setBusy(false);

    if (!result.ok) {
      toast(result.error);
      return;
    }
    setSentTo(result.email);
  }

  async function resend() {
    const result = await act.resendVerification(sentTo);
    toast(result.ok ? 'Verification email sent again' : result.error);
  }

  return (
    <div className="login">
      <div className="hero">
        <img src={WILD} alt="Wildcats mascot" />
        <p>Create a student account to report lost items and track them.</p>
      </div>

      <div>
        <Brand />
        <h2>{sentTo ? 'Check your email' : 'Create account'}</h2>
        <span className="brush" />

        {sentTo ? (
          <>
            <div className="note">
              We sent a verification link to <b>{sentTo}</b>. Open your school inbox and click the link,
              then log in. Check the spam folder if you don&apos;t see it.
            </div>
            <div className="row">
              <Link className="btn g" to="/login">Go to log in</Link>
              <button type="button" className="btn l" onClick={resend}>Send the email again</button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="reg-email">School email</label>
            <input id="reg-email" name="email" type="email" required autoComplete="email" placeholder="name@cit.edu" />

            <label htmlFor="reg-id">Student ID</label>
            <input id="reg-id" name="studentId" required maxLength={20} placeholder="e.g. 2021-00001" />

            <label htmlFor="reg-name">Full name</label>
            <input id="reg-name" name="name" required maxLength={60} autoComplete="name" />

            <label htmlFor="reg-pw">Password</label>
            <PasswordInput id="reg-pw" name="pw" required minLength={6} autoComplete="new-password" />

            <label htmlFor="reg-confirm">Confirm password</label>
            <PasswordInput id="reg-confirm" name="confirm" required autoComplete="new-password" />

            <p className="sub">Use your CIT-U school email. You&apos;ll get a link to verify it.</p>
            <div className="row">
              <button className="btn g" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
            </div>
          </form>
        )}

        <p className="sub">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
