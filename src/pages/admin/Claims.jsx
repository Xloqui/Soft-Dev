import { useState } from 'react';
import ClaimReviewCard from '../../components/ClaimReviewCard.jsx';
import AskQuestionDialog from '../../components/AskQuestionDialog.jsx';
import RejectClaimDialog from '../../components/RejectClaimDialog.jsx';
import StatusPill from '../../components/StatusPill.jsx';
import { useStore } from '../../data/storeContext.js';
import { toast } from '../../lib/toast.js';

// STAFF ONLY: compare each student's proof of ownership with the item's hidden details,
// then approve or reject.
export default function Claims() {
  const { state, session, act } = useStore();
  const [rejecting, setRejecting] = useState(null);
  const [asking, setAsking] = useState(null);
  const findItem = id => state.items.find(i => i.id === id);

  // Only claims for items from this admin's building.
  const mine = state.claims.filter(c => findItem(c.itemId)?.building === session.building);
  const pending = mine.filter(c => c.status === 'pending');
  const past = mine.filter(c => c.status !== 'pending');

  // The lost report this claim came from (the student's report that staff matched to the item).
  const reportFor = claim => state.lost.find(
    l => l.ownerId === claim.ownerId && (l.matched || []).includes(claim.itemId),
  );

  async function approve(claim) {
    const result = await act.decideClaim(claim.id, true);
    toast(result.ok ? `Claim approved. ${claim.ownerName} has been told to pick it up.` : result.error);
  }

  async function sendQuestion(question) {
    const result = await act.askClaimQuestion(asking.id, question);
    if (result.ok) setAsking(null);
    toast(result.ok ? `Question sent to ${asking.ownerName}` : result.error);
  }

  async function confirmReject(reason) {
    const result = await act.decideClaim(rejecting.id, false, reason);
    toast(result.ok ? 'Claim rejected' : result.error);
    setRejecting(null);
  }

  return (
    <>
      <h2>Claims to review</h2>
      <span className="brush" />
      <p className="sub">
        Compare the student&apos;s proof with the 🔒 hidden details. Matching words are highlighted.
      </p>

      {pending.length ? pending.map(claim => (
        <ClaimReviewCard
          key={claim.id}
          claim={claim}
          item={findItem(claim.itemId)}
          report={reportFor(claim)}
          studentPhoto={state.accounts.find(a => a.id === claim.ownerId && a.role === 'student')?.photo}
          onApprove={approve}
          onReject={setRejecting}
          onAsk={setAsking}
        />
      )) : (
        <div className="empty">No claims waiting for review.</div>
      )}

      <h4>Past decisions</h4>
      {past.length ? past.map(claim => (
        <p key={claim.id}>
          {claim.ownerName} – {findItem(claim.itemId)?.name}{' '}
          <StatusPill status={claim.status}>{claim.status === 'cancelled' ? 'cancelled by student' : claim.status}</StatusPill>
          {claim.reason && <><br /><small className="sub">Reason: {claim.reason}</small></>}
        </p>
      )) : (
        <p className="sub">None yet.</p>
      )}

      <AskQuestionDialog claim={asking} onAsk={sendQuestion} onClose={() => setAsking(null)} />
      <RejectClaimDialog claim={rejecting} onReject={confirmReject} onClose={() => setRejecting(null)} />
    </>
  );
}
