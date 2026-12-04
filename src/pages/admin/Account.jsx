import Avatar from '../../components/Avatar.jsx';
import ChangePasswordForm from '../../components/ChangePasswordForm.jsx';
import { useStore } from '../../data/storeContext.js';
import { buildingLabel, pickupOffice } from '../../lib/buildings.js';

// The building admin's account: which building it handles, and a password change.
export default function Account() {
  const { session } = useStore();

  return (
    <>
      <h2>Account</h2>
      <span className="brush" />

      <div className="card profile-card">
        <Avatar name={session.name} />
        <div>
          <h3>{session.name}</h3>
          <p>Username: <b className="nowrap">{session.username}</b></p>
          <p>Handles: {buildingLabel(session.building)}</p>
          <p>Pickup office: {pickupOffice(session.building)}</p>
        </div>
      </div>

      <div className="two profile-forms" style={{ marginTop: 14 }}>
        <ChangePasswordForm />
        <div className="card">
          <h3>Shared account</h3>
          <p>
            Everyone working at this building&apos;s lost and found office uses this account.
            If you change the password, tell the other staff the new one.
          </p>
        </div>
      </div>
    </>
  );
}
