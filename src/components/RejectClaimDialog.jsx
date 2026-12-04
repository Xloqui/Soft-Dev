import Dialog from './Dialog.jsx';

// Staff confirm a rejection and can give the student a short reason.
// `claim` is the claim being rejected, or null when closed.
export default function RejectClaimDialog({ claim, onReject, onClose }) {
  function handleSubmit(e) {
    e.preventDefault();
    onReject(String(new FormData(e.target).get('reason') || ''));
  }

  return (
    <Dialog open={Boolean(claim)} onClose={onClose}>
      {claim && (
        <>
          <h3>Reject this claim?</h3>
          <p className="sub">
            {claim.ownerName} will be told their claim was rejected, and the item becomes available again.
            They won&apos;t be able to claim this item again.
          </p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="reject-reason">Reason for the student (optional)</label>
            <textarea
              id="reject-reason"
              name="reason"
              maxLength={200}
              placeholder="e.g. The details you gave don't match the item."
            />
            <div className="row">
              <button className="btn r">Reject claim</button>
              <button type="button" className="btn l" onClick={onClose}>Cancel</button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
