import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import PhotoPicker from '../../components/PhotoPicker.jsx';
import EditLostReportDialog from '../../components/EditLostReportDialog.jsx';
import LostReportCard from '../../components/LostReportCard.jsx';
import { CATEGORIES, REPORT_BUILDINGS } from '../../data/constants.js';
import { useStore } from '../../data/storeContext.js';
import { readReportForm, toLocalInput } from '../../lib/lostReport.js';
import { readPhotoField } from '../../lib/photo.js';
import { reportStage } from '../../lib/reportStage.js';
import { toast } from '../../lib/toast.js';

export default function ReportLostItem() {
  const { state, session, act } = useStore();
  const navigate = useNavigate();
  const [removing, setRemoving] = useState(null);
  const [editing, setEditing] = useState(null);
  const [maxDate, setMaxDate] = useState(() => toLocalInput(new Date()));

  const myReports = state.lost.filter(l => l.ownerId === session.id);

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const { fields, error } = readReportForm(form);

    if (error) {
      toast(error);
      return;
    }

    const result = await act.addLostReport({ ...fields, photo: (await readPhotoField(form)) || '' });
    if (!result.ok) {
      toast(result.error);
      return;
    }
    form.reset();
    setMaxDate(toLocalInput(new Date()));
    toast('Report submitted. Staff will check the found items.');
  }

  async function saveEdit(fields) {
    const result = await act.updateLostReport(editing.id, fields);
    setEditing(null);
    toast(result.ok ? 'Report updated' : result.error);
  }

  async function confirmRemove() {
    const result = await act.removeLostReport(removing.id);
    setRemoving(null);
    toast(result.ok ? 'Report removed' : result.error);
  }

  return (
    <>
      <h2>Report a lost item</h2>
      <p className="sub">
        Give as many details as you can so staff can identify your item. Staff will check the found
        items and notify you if something matches.
      </p>

      <form onSubmit={handleSubmit} className="two">
        <div>
          <label htmlFor="lost-name">Item name</label>
          <input id="lost-name" name="name" required maxLength={60} placeholder="e.g. Black umbrella" />
        </div>
        <div>
          <label htmlFor="lost-cat">Category</label>
          <select id="lost-cat" name="cat">
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="lost-color">Color</label>
          <input id="lost-color" name="color" maxLength={30} />
        </div>
        <div>
          <label htmlFor="lost-building">Where you lost it</label>
          <select id="lost-building" name="building" defaultValue="UNSURE">
            {REPORT_BUILDINGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="lost-date">Date / time lost</label>
          <input id="lost-date" type="datetime-local" name="date" required max={maxDate} />
        </div>
        <p className="sub" style={{ gridColumn: '1 / -1', margin: '6px 0 0' }}>
          Choosing a building sends your report to that building&apos;s lost and found admin.
          Choose &quot;Not sure&quot; and all building admins will check it.
        </p>
        <div style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="lost-desc">Description</label>
          <textarea
            id="lost-desc"
            name="desc"
            required
            maxLength={400}
            placeholder="Brand, marks, contents, and the exact spot if you know it (e.g. room 301, library 2nd floor)"
          />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <PhotoPicker
            id="lost-photo"
            hint="Optional: a photo of the item (or one like it). Only the staff checking your report can see it."
          />
        </div>
        <div className="row" style={{ gridColumn: '1 / -1' }}>
          <button className="btn">Submit report</button>
          <button type="button" className="btn l" onClick={() => navigate('/student/reports')}>
            View my reports &amp; notices
          </button>
        </div>
      </form>

      <h4>My reports</h4>
      <div className="stack">
        <AnimatePresence initial={false} mode="popLayout">
          {myReports.map(r => (
            <LostReportCard
              key={r.id}
              report={r}
              stage={reportStage(r, state.claims, state.items)}
              onRemove={setRemoving}
              onEdit={setEditing}
            />
          ))}
        </AnimatePresence>
      </div>
      {!myReports.length && <div className="empty">You have not reported anything yet. Your reports will show up here.</div>}

      <EditLostReportDialog report={editing} onSave={saveEdit} onClose={() => setEditing(null)} />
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
