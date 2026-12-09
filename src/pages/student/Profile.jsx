import Avatar from '../../components/Avatar.jsx';
import ChangePasswordForm from '../../components/ChangePasswordForm.jsx';
import { useStore } from '../../data/storeContext.js';
import { readPhoto } from '../../lib/photo.js';
import { claimStatus, reportStage } from '../../lib/reportStage.js';
import { toast } from '../../lib/toast.js';

// The logged-in student's account: their info and photo, a summary of their activity,
// and forms to change their name and password.
export default function Profile() {
  const { state, session, act } = useStore();

  // Current activity: finished reports and claims move to "Items returned" instead of being counted twice.
  const reports = state.lost.filter(l => l.ownerId === session.id);
  const returned = reports.filter(r => reportStage(r, state.claims, state.items).status === 'returned').length;
  const activeReports = reports.length - returned;
  const claimsInProgress = state.claims
    .filter(c => c.ownerId === session.id)
    .filter(c => ['pending', 'approved'].includes(claimStatus(c, state.claims, state.items.find(i => i.id === c.itemId))))
    .length;

  async function saveName(e) {
    e.preventDefault();
    const result = await act.updateProfileName(new FormData(e.target).get('name'));
    toast(result.ok ? 'Name updated' : result.error);
  }

  async function changePhoto(e) {
    const photo = await readPhoto(e.target.files[0], 480);   // profile photos stay small
    e.target.value = '';
    if (!photo) {
      toast('That file is not a photo we can use');
      return;
    }
    const result = await act.updateProfilePhoto(photo);
    toast(result.ok ? 'Profile photo updated' : result.error);
  }

  async function removePhoto() {
    const result = await act.updateProfilePhoto('');
    toast(result.ok ? 'Profile photo removed' : result.error);
  }

  return (
    <>
      <h2>My profile</h2>

      <div className="card profile-card">
        <Avatar name={session.name} photo={session.photo} />
        <div>
          <h3>{session.name}</h3>
          <p>Student ID: <b className="nowrap">{session.studentId}</b></p>
          <p>Email: <span className="nowrap">{session.email}</span></p>
          <p>Account type: Student</p>
          <div className="row" style={{ marginTop: 6 }}>
            <label className="btn l file-btn">
              {session.photo ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/*" onChange={changePhoto} aria-label="Profile photo" />
            </label>
            {session.photo && <button type="button" className="btn l" onClick={removePhoto}>Remove photo</button>}
          </div>
          <p className="sub">Optional. Staff see it when checking your claim and handing over your item.</p>
        </div>
      </div>

      <div className="stats" style={{ marginTop: 14 }}>
        <div className="stat"><b>{activeReports}</b>Active reports</div>
        <div className="stat"><b>{claimsInProgress}</b>Claims in progress</div>
        <div className="stat"><b>{returned}</b>Items returned</div>
      </div>

      <div className="two profile-forms">
        <form onSubmit={saveName} className="card">
          <h3>Change name</h3>
          <label htmlFor="profile-name">Full name</label>
          <input id="profile-name" name="name" required maxLength={60} defaultValue={session.name} autoComplete="name" />
          <p className="sub">Staff see this name on your reports and claims.</p>
          <div className="row">
            <button className="btn g">Save name</button>
          </div>
        </form>

        <ChangePasswordForm />
      </div>
    </>
  );
}
