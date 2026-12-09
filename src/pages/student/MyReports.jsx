import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
import ClaimDialog from '../../components/ClaimDialog.jsx';
import ClaimQuestions from '../../components/ClaimQuestions.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EditLostReportDialog from '../../components/EditLostReportDialog.jsx';
import LostReportCard from '../../components/LostReportCard.jsx';
import StatusPill from '../../components/StatusPill.jsx';
import { ITEM_STATUS } from '../../data/constants.js';
import { CategoryIcon } from '../../components/Icon.jsx';
import { useStore } from '../../data/storeContext.js';
import { capitalize, formatDate } from '../../lib/helpers.js';
import { buildingLabel, pickupOffice } from '../../lib/buildings.js';
import { claimStatus, reportStage } from '../../lib/reportStage.js';
import { toast } from '../../lib/toast.js';

const NOTES_SHOWN = 5;

// Choices for the "Show" filter on My lost item reports (labels come from lib/reportStage.js).
const STAGE_FILTERS = [
  'Waiting for staff',
  'Staff found a match',
  'Claim under review',
  'Ready for pickup',
  'Returned to you',
];

// Student's notices, their lost reports (with matches staff picked), and their claims.
// RULE: students only ever see the found items that staff matched to THEIR report.
export default function MyReports() {
  const { state, session, act } = useStore();
  const [claiming, setClaiming] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [editing, setEditing] = useState(null);
  const [stageFilter, setStageFilter] = useState('');
  const [showAllNotes, setShowAllNotes] = useState(false);

  // Remember which notices were unread on arrival, so we can mark them "New".
  const [newIds] = useState(
    () => new Set(state.notes.filter(n => n.owner === session.id && !n.read).map(n => n.id)),
  );

  // Opening this page marks the student's notices as read.
  useEffect(() => {
    act.markNotesRead(session.id);
  }, [act, session.id]);

  const notes = state.notes.filter(n => n.owner === session.id);
  const reports = state.lost.filter(l => l.ownerId === session.id);
  const claims = state.claims.filter(c => c.ownerId === session.id);
  const findItem = id => state.items.find(i => i.id === id);
  const stages = reports.map(r => reportStage(r, state.claims, state.items));
  const count = status => stages.filter(s => s.status === status).length;

  // This student's latest claim for an item (or undefined).
  const myClaimFor = itemId => claims.find(c => c.itemId === itemId);

  async function submitClaim(itemId, proof, proofPhoto) {
    const result = await act.submitClaim(itemId, proof, proofPhoto);
    setClaiming(null);
    toast(result.ok ? 'Claim submitted. Staff will review it.' : result.error);
  }

  async function saveEdit(fields) {
    const result = await act.updateLostReport(editing.id, fields);
    setEditing(null);
    toast(result.ok ? 'Report updated' : result.error);
  }

  async function answerQuestion(claimId, answer, done) {
    const result = await act.answerClaimQuestion(claimId, answer);
    if (result.ok) done();
    toast(result.ok ? 'Answer sent to staff' : result.error);
  }

  async function confirmCancel() {
    const result = await act.cancelClaim(cancelling.id);
    setCancelling(null);
    toast(result.ok ? 'Claim cancelled' : result.error);
  }

  async function confirmRemove() {
    const result = await act.removeLostReport(removing.id);
    setRemoving(null);
    toast(result.ok ? 'Report removed' : result.error);
  }

  return (
    <>
      <h2>My reports &amp; notices</h2>

      <div className="stats">
        <div className="stat"><b>{reports.length}</b>Reports</div>
        <div className="stat"><b>{reports.filter(r => r.status === 'matched').length}</b>Matches found</div>
        <div className="stat"><b>{stages.filter(s => s.label === 'Claim under review').length}</b>Claims in review</div>
        <div className="stat"><b>{count('approved')}</b>Ready for pickup</div>
      </div>

      <h4>Notices</h4>
      {notes.length
        ? (
          <>
            {notes.slice(0, showAllNotes ? notes.length : NOTES_SHOWN).map(n => (
              <div key={n.id} className="note">
                {newIds.has(n.id) && <><StatusPill status="available">New</StatusPill>{' '}</>}
                {n.text}
                <br />
                <small>{formatDate(n.date)}</small>
              </div>
            ))}
            {notes.length > NOTES_SHOWN && (
              <button type="button" className="btn l" onClick={() => setShowAllNotes(v => !v)}>
                {showAllNotes ? 'Show fewer' : `Show all ${notes.length} notices`}
              </button>
            )}
          </>
        )
        : <div className="empty">Nothing yet. Staff will message you here when they find a match.</div>}

      <h4>My lost item reports</h4>
      {reports.length > 1 && (
        <div className="row" style={{ marginBottom: 10 }}>
          <label htmlFor="stage-filter" style={{ margin: 0 }}>Show</label>
          <select
            id="stage-filter"
            style={{ width: 'auto' }}
            value={stageFilter}
            onChange={e => setStageFilter(e.target.value)}
          >
            <option value="">All reports ({reports.length})</option>
            {STAGE_FILTERS.map(label => {
              const n = stages.filter(s => s.label === label).length;
              return <option key={label} value={label} disabled={!n}>{label} ({n})</option>;
            })}
          </select>
        </div>
      )}
      <div className="stack">
        <AnimatePresence initial={false} mode="popLayout">
          {reports.map((report, index) => {
            if (stageFilter && stages[index].label !== stageFilter) return null;
            const matches = (report.matched || []).map(findItem).filter(Boolean);

            return (
              <LostReportCard
                key={report.id}
                report={report}
                stage={stages[index]}
                onRemove={setRemoving}
                onEdit={setEditing}
              >
                {matches.length ? (
                  <>
                    <p><b>Staff found possible match(es):</b></p>
                    {report.staffMsg && <div className="note">{report.staffMsg}</div>}
                    {matches.map(item => {
                      const mine = myClaimFor(item.id);
                      const mineStatus = mine && claimStatus(mine, state.claims, item);

                      let action;
                      if (mineStatus === 'pending') {
                        action = (
                          <>
                            <StatusPill status="pending">Your claim is under review</StatusPill>
                            <button type="button" className="btn l" onClick={() => setCancelling(mine)}>Cancel claim</button>
                          </>
                        );
                      } else if (mineStatus === 'rejected') {
                        action = <StatusPill status="rejected">Your claim was rejected</StatusPill>;
                      } else if (item.status === 'available') {
                        action = <button type="button" className="btn g" onClick={() => setClaiming(item)}>Claim</button>;
                      } else {
                        action = <StatusPill status={item.status}>{ITEM_STATUS[item.status]}</StatusPill>;
                      }

                      return (
                        <div key={item.id}>
                          <div className="row">
                            <span className="match-name"><CategoryIcon cat={item.cat} size={18} /> {item.name} – {item.loc} ({buildingLabel(item.building)})</span>
                            {action}
                          </div>
                          {mineStatus === 'pending' && <ClaimQuestions claim={mine} onAnswer={answerQuestion} />}
                        </div>
                      );
                    })}
                  </>
                ) : (
                  <>
                    {((report.rejectedItems || []).length > 0 || report.reopened) && (
                      <div className="note">
                        The item staff matched earlier turned out not to be yours. Your report is back on the waiting list.
                      </div>
                    )}
                    <p>Staff are still checking the found items for your request.</p>
                  </>
                )}
              </LostReportCard>
            );
          })}
        </AnimatePresence>
      </div>
      {!reports.length && <div className="empty">No reports yet. Use “Report lost item” to start one.</div>}

      <h4>My claims</h4>
      {claims.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Item</th><th>Submitted</th><th>Status</th></tr>
            </thead>
            <tbody>
              {claims.map(c => {
                const item = findItem(c.itemId);
                const status = claimStatus(c, state.claims, item);
                const labels = {
                  approved: `Approved – pick up at ${pickupOffice(item?.building)}`,
                  returned: 'Returned to you',
                  cancelled: 'Cancelled by you',
                };

                return (
                  <tr key={c.id}>
                    <td>{item?.name}</td>
                    <td>{formatDate(c.date)}</td>
                    <td>
                      <StatusPill status={status}>{labels[status] || capitalize(status)}</StatusPill>
                      {status === 'rejected' && c.reason && <div className="sub">Reason: {c.reason}</div>}
                      {status === 'pending' && (
                        <div>
                          <button type="button" className="btn l small" onClick={() => setCancelling(c)}>Cancel claim</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">You have not submitted any claims.</div>
      )}

      <EditLostReportDialog report={editing} onSave={saveEdit} onClose={() => setEditing(null)} />
      <ClaimDialog item={claiming} onSubmit={submitClaim} onClose={() => setClaiming(null)} />
      <ConfirmDialog
        open={Boolean(cancelling)}
        title="Cancel this claim?"
        message={cancelling
          ? `Staff will stop reviewing your claim for "${findItem(cancelling.itemId)?.name}". You can claim it again later while it's still available.`
          : ''}
        confirmLabel="Cancel claim"
        onConfirm={confirmCancel}
        onClose={() => setCancelling(null)}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove this report?"
        message={removing ? `"${removing.name}" will be removed and staff will stop looking for it.` : ''}
        confirmLabel="Remove report"
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
