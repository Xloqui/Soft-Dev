import { useState } from 'react';
import { buildingLabel, pickupOffice } from '../lib/buildings.js';
import { readPhoto } from '../lib/photo.js';
import Dialog from './Dialog.jsx';

const MIN_PROOF = 10;

// Asks the student for proof of ownership before submitting a claim.
// `item` is the found item being claimed, or null when closed.
// Only the item's name and place are shown - the rest stays with staff to verify the proof.
export default function ClaimDialog({ item, onSubmit, onClose }) {
  const [error, setError] = useState('');

  function close() {
    setError('');
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const proof = String(form.get('proof') || '').trim();

    if (proof.length < MIN_PROOF) {
      setError(`Please write at least ${MIN_PROOF} characters so staff can verify you.`);
      return;
    }
    setError('');
    onSubmit(item.id, proof, await readPhoto(form.get('proofPhoto')));
  }

  return (
    <Dialog open={Boolean(item)} onClose={close}>
      {item && (
        <>
          <h3>Claim: {item.name}</h3>
          <p className="sub">
            Found at {item.loc} ({buildingLabel(item.building)}). If approved, you&apos;ll pick it up at {pickupOffice(item.building)}.
          </p>
          <p className="sub">
            Describe something only the owner would know (marks, contents, lock screen, serial no.).
            Staff will compare it with the item.
          </p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="claim-proof">Proof of ownership</label>
            <textarea id="claim-proof" name="proof" required aria-invalid={Boolean(error)} />
            {error && <div className="note" role="alert">{error}</div>}

            <label htmlFor="claim-photo">Photo proof (optional)</label>
            <input id="claim-photo" type="file" accept="image/*" name="proofPhoto" />
            <p className="sub">
              e.g. a receipt, or an old photo of you with the item. Only the staff reviewing your claim see it.
            </p>
            <div className="row">
              <button className="btn g">Submit claim</button>
              <button type="button" className="btn l" onClick={close}>Cancel</button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
