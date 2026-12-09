import Avatar from './Avatar.jsx';
import Dialog from './Dialog.jsx';

// Staff hand an approved item to its owner.
// The owner comes from the approved claim, so nobody has to type it (and nobody types the wrong student).
// `item` is the item being returned, or null when closed. `owner` is { name, id, photo } of the approved claimant.
export default function RecordReturnDialog({ item, owner, onSave, onClose }) {
  function handleSubmit(e) {
    e.preventDefault();
    onSave(String(new FormData(e.target).get('releasedBy') || ''));
  }

  return (
    <Dialog open={Boolean(item)} onClose={onClose}>
      {item && (
        <>
          <h3>Record return: {item.name}</h3>

          <div className="card profile-card" style={{ margin: '8px 0' }}>
            <Avatar name={owner?.name || '?'} photo={owner?.photo} size={52} zoom />
            <div>
              <p style={{ margin: 0 }}>Hand over to</p>
              <h3 style={{ margin: 0 }}>{owner?.name || 'Unknown student'}</h3>
              <p style={{ margin: 0 }}>Student ID: <b className="nowrap">{owner?.id || '—'}</b></p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="released-by">Released by (your name)</label>
            <input id="released-by" name="releasedBy" required maxLength={60} autoComplete="name" />
            <p className="sub">Several staff may share this building account, so type your own name.</p>

            <label className="pick">
              <input type="checkbox" name="checkedId" required />
              <span>I checked the student&apos;s school ID and it matches the name and ID above.</span>
            </label>

            <p className="sub">The date and time of return are saved automatically when you click Record return.</p>

            <div className="row">
              <button className="btn g">Record return</button>
              <button type="button" className="btn l" onClick={onClose}>Cancel</button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
