import { formatDate } from '../lib/helpers.js';
import { buildingLabel } from '../lib/buildings.js';
import { sharedWords } from '../lib/matching.js';
import Avatar from './Avatar.jsx';
import Highlight from './Highlight.jsx';
import Icon, { CategoryIcon } from './Icon.jsx';
import ZoomPhoto from './ZoomPhoto.jsx';

// STAFF ONLY: one pending claim, with the student's proof next to the item's hidden details.
// Words found in both are highlighted to help staff decide.
export default function ClaimReviewCard({ claim, item, report, studentPhoto, onApprove, onReject, onAsk }) {
  const hidden = item?.hidden || '';
  // The proof plus every answer the student gave to staff questions.
  const questions = claim.questions || [];
  const allProof = [claim.proof, ...questions.map(q => q.answer)].join(' ');
  const inHidden = sharedWords(allProof, hidden);
  const inDescription = sharedWords(allProof, item?.desc).filter(w => !inHidden.includes(w));
  const waitingForAnswer = questions.some(q => !q.answer);

  return (
    <div className="card claim-review">
      <div className="report-head">
        <Avatar name={claim.ownerName} photo={studentPhoto} size={44} zoom />
        <h3>{claim.ownerName} is claiming {item?.name}</h3>
      </div>
      <p>
        Student ID {claim.ownerStudentId} · claimed {formatDate(claim.date)}
        <br />
        <CategoryIcon cat={item?.cat} size={16} /> {item?.cat} · {item?.color || '—'} · found at {item?.loc} · {formatDate(item?.date)}
      </p>

      {report && (
        <p>
          <b>Their lost report:</b> {report.name} – {report.desc}
          {' '}({report.color || 'no color'}, lost in: {buildingLabel(report.building)}, {formatDate(report.date)})
        </p>
      )}

      {(claim.proofPhoto || report?.photo) && (
        <div className="row photo-row">
          {claim.proofPhoto && (
            <figure>
              <ZoomPhoto className="proof-photo" src={claim.proofPhoto} alt="Student's photo proof" />
              <figcaption>Photo proof from the student</figcaption>
            </figure>
          )}
          {report?.photo && (
            <figure>
              <ZoomPhoto className="proof-photo" src={report.photo} alt="Photo from the student's lost report" />
              <figcaption>Photo from their lost report</figcaption>
            </figure>
          )}
        </div>
      )}

      <div className="compare">
        <div className="note">
          <b>Student&apos;s proof</b>
          <p><Highlight text={claim.proof} words={[...inHidden, ...inDescription]} /></p>
        </div>
        <div className="note secret">
          <b><Icon name="lock" size={15} /> Hidden details (staff only)</b>
          <p>
            {hidden
              ? <Highlight text={hidden} words={inHidden} />
              : <i>No hidden details recorded. Check the item itself before approving.</i>}
          </p>
        </div>
      </div>

      {questions.length > 0 && (
        <div className="qa">
          {questions.map((q, i) => (
            <div key={i} className="note">
              <b>You asked:</b> {q.question} <small className="sub">({formatDate(q.askedAt)})</small>
              <br />
              {q.answer
                ? <><b>Student answered:</b> <Highlight text={q.answer} words={[...inHidden, ...inDescription]} /></>
                : <i>Waiting for the student&apos;s answer…</i>}
            </div>
          ))}
        </div>
      )}

      <p className="verdict">
        {inHidden.length
          ? <><Icon name="check" size={16} className="ok" /> Proof matches hidden details: <b>{inHidden.join(', ')}</b></>
          : hidden
            ? <><Icon name="alert" size={16} className="warn" /> No words in common with the hidden details. Use &quot;Ask for more details&quot; before approving.</>
            : null}
        {inDescription.length > 0 && (
          <><br />Also mentions details from the description: {inDescription.join(', ')}</>
        )}
      </p>

      <div className="row">
        <button type="button" className="btn g" onClick={() => onApprove(claim)}>Approve</button>
        <button type="button" className="btn r" onClick={() => onReject(claim)}>Reject</button>
        <button type="button" className="btn l" onClick={() => onAsk(claim)} disabled={waitingForAnswer}>
          {waitingForAnswer ? 'Waiting for answer' : 'Ask for more details'}
        </button>
      </div>
    </div>
  );
}
