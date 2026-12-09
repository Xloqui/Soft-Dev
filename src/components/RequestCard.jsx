import { buildingLabel, isUnsure } from '../lib/buildings.js';
import { formatDate } from '../lib/helpers.js';
import { rankMatches } from '../lib/matching.js';
import { CategoryIcon } from './Icon.jsx';
import StatusPill from './StatusPill.jsx';
import ZoomPhoto from './ZoomPhoto.jsx';

// Staff view of one student's lost report, with every open found item as a checkbox.
// Items are sorted by match score (see lib/matching.js), best match first.
export default function RequestCard({ report, openItems, onNotify, allItems = [] }) {
  // Items this student already claimed and was rejected for are never suggested again.
  const rejected = report.rejectedItems || [];
  const ranked = rankMatches(report, openItems.filter(i => !rejected.includes(i.id)));
  const rejectedNames = rejected.map(id => allItems.find(i => i.id === id)?.name).filter(Boolean);
  const bestId = ranked[0]?.suggested ? ranked[0].item.id : null;

  function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    onNotify(report.id, form.getAll('match').map(Number), form.get('msg'));
  }

  const pick = ({ item, score, reasons, suggested, impossible }) => (
    <label key={item.id} className={`pick${impossible ? ' unlikely' : ''}`}>
      <input
        type="checkbox"
        name="match"
        value={item.id}
        defaultChecked={(report.matched || []).includes(item.id)}
      />
      <span>
        <CategoryIcon cat={item.cat} size={16} /> <b>{item.name}</b> – {item.desc}
        <br />
        <small>{item.cat} · {item.color || '—'} · found at {item.loc} · {formatDate(item.date)}</small>
        {item.id === bestId && <> <StatusPill status="approved">Best match</StatusPill></>}
        {suggested && <> <StatusPill status="available">Suggested</StatusPill></>}
        {reasons.length > 0 && (
          <span className="why">
            {impossible ? 'Unlikely: ' : `Score ${score} · `}
            {reasons.join(' · ')}
          </span>
        )}
      </span>
    </label>
  );

  return (
    <div className="card">
      <h3>{report.name} <small className="sub">from {report.ownerName}</small></h3>
      <div className="row" style={{ marginTop: 2 }}>
        <StatusPill status={isUnsure(report) ? 'pending' : 'available'}>{buildingLabel(report.building)}</StatusPill>
        {isUnsure(report) && <small className="sub">Shared with all building admins</small>}
      </div>
      {rejectedNames.length > 0 && (
        <div className="note">
          Back on the list: the student&apos;s claim for <b>{rejectedNames.join(', ')}</b> was rejected, so keep looking.
        </div>
      )}
      <ZoomPhoto className="proof-photo" src={report.photo} alt={`Student's photo of ${report.name}`} />
      <p>{report.desc}</p>
      <p>
        {report.cat} · {report.color || '—'} · {formatDate(report.date)}
        {report.created && <> · sent {formatDate(report.created)}</>}
      </p>
      {report.notified && <div className="note">Student last notified {formatDate(report.notified)}.</div>}

      <form onSubmit={handleSubmit}>
        <h4>Check against found items</h4>
        <p className="sub">Sorted by how well each item matches the report. Best matches are at the top.</p>
        {ranked.length
          ? ranked.map(pick)
          : <div className="empty">Your building has no open found items yet.</div>}

        <label htmlFor={`msg-${report.id}`}>Message to student (optional)</label>
        <textarea
          id={`msg-${report.id}`}
          name="msg"
          placeholder="e.g. Please bring your school ID to the office."
          defaultValue={report.staffMsg || ''}
        />

        <div className="row">
          <button className="btn g" disabled={!openItems.length}>
            {report.status === 'matched' ? 'Update & notify student again' : 'Notify student of match'}
          </button>
        </div>
      </form>
    </div>
  );
}
