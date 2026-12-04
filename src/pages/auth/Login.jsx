import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Brand from '../../components/Brand.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';
import { WILD } from '../../data/constants.js';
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

  return (
    <div className="login">
      <div className="hero">
        <img src={WILD} alt="Wildcats mascot" />
        <p>Lost something on campus? Report it and the Wildcats staff will help you find it.</p>
      </div>

      <div>
        <Brand />

        <nav>
          <button type="button" className={isStudent ? 'on' : ''} onClick={() => { setRole('student'); setUnverified(''); }}>
            Student
          </button>
          <button type="button" className={!isStudent ? 'on' : ''} onClick={() => { setRole('admin'); setUnverified(''); }}>
            Admin / Staff
          </button>
        </nav>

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

          <div className="row">
            <button className="btn g" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
          </div>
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
      </div>
    </div>
  );
}
