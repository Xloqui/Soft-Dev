import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import ItemCard from '../../components/ItemCard.jsx';
import RecordReturnDialog from '../../components/RecordReturnDialog.jsx';
import { useStore } from '../../data/storeContext.js';
import { formatDate } from '../../lib/helpers.js';
import { toast } from '../../lib/toast.js';

// Staff record handovers and handle unclaimed items.
export default function Returns() {
  const { state, session, act } = useStore();
  const [returning, setReturning] = useState(null);
  const withStatus = status => state.items.filter(i => i.building === session.building && i.status === status);

  // The student whose claim was approved for an item.
  function ownerOf(item) {
    const claim = item && state.claims.find(c => c.itemId === item.id && c.status === 'approved');
    if (!claim) return null;
    const account = state.accounts.find(a => a.id === claim.ownerId && a.role === 'student');
    return { name: claim.ownerName, id: claim.ownerStudentId, photo: account?.photo || '' };
  }

  async function relist(item) {
    const result = await act.setItemStatus(item.id, 'available');
    toast(result.ok ? `"${item.name}" is available again` : result.error);
  }

  async function saveReturn(releasedBy) {
    const result = await act.recordReturn(returning.id, { releasedBy, idChecked: true });
    setReturning(null);
    toast(result.ok ? 'Return recorded. The student has been notified.' : result.error);
  }

  const section = (title, items, renderAction) => (
    <>
      <h4>{title}</h4>
      {items.length ? (
        <div className="grid">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map(item => (
              <ItemCard key={item.id} item={item}>{renderAction?.(item)}</ItemCard>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="empty">None.</div>
      )}
    </>
  );

  return (
    <>
      <h2>Returns &amp; unclaimed</h2>
      <p className="sub">Hand approved items to their owners, and re-list unclaimed ones if someone asks.</p>
      {section('Approved – ready for handover', withStatus('approved'), item => {
        const owner = ownerOf(item);
        return (
          <>
            {owner && <small className="sub">For {owner.name} ({owner.id})</small>}
            <button type="button" className="btn g" onClick={() => setReturning(item)}>Record return</button>
          </>
        );
      })}
      {section('Returned', withStatus('returned'), item => item.returnRecord && (
        <div className="note return-record">
          Returned {formatDate(item.returnRecord.date)}
          <br />
          To: <b>{item.returnRecord.receivedBy || '—'}</b>{item.returnRecord.receivedById && ` (${item.returnRecord.receivedById})`}
          <br />
          Released by: <b>{item.returnRecord.releasedBy}</b>
        </div>
      ))}
      {section('Unclaimed', withStatus('unclaimed'), item => (
        <button type="button" className="btn l" onClick={() => relist(item)}>
          Re-list
        </button>
      ))}

      <RecordReturnDialog
        item={returning}
        owner={ownerOf(returning)}
        onSave={saveReturn}
        onClose={() => setReturning(null)}
      />
    </>
  );
}
