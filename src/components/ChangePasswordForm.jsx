import { useStore } from '../data/storeContext.js';
import { toast } from '../lib/toast.js';
import PasswordInput from './PasswordInput.jsx';

// Change-password card, used on the student profile and the admin account page.
export default function ChangePasswordForm() {
  const { act } = useStore();

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const result = await act.changePassword(Object.fromEntries(new FormData(form)));

    if (!result.ok) {
      toast(result.error);
      return;
    }
    form.reset();
    toast('Password changed. Use it the next time you log in.');
  }

  return (
    <form onSubmit={handleSubmit} className="card">
      <h3>Change password</h3>
      <label htmlFor="profile-current">Current password</label>
      <PasswordInput id="profile-current" name="current" required autoComplete="current-password" />

      <label htmlFor="profile-pw">New password</label>
      <PasswordInput id="profile-pw" name="pw" required minLength={6} autoComplete="new-password" />

      <label htmlFor="profile-confirm">Confirm new password</label>
      <PasswordInput id="profile-confirm" name="confirm" required autoComplete="new-password" />

      <p className="sub">At least 6 characters.</p>
      <div className="row">
        <button className="btn g">Change password</button>
      </div>
    </form>
  );
}
