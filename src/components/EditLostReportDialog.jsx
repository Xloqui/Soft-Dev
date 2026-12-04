import { CATEGORIES, REPORT_BUILDINGS } from '../data/constants.js';
import { readReportForm, toLocalInput } from '../lib/lostReport.js';
import { readPhotoField } from '../lib/photo.js';
import { toast } from '../lib/toast.js';
import Dialog from './Dialog.jsx';
import PhotoPicker from './PhotoPicker.jsx';

// Lets a student fix their own lost report while staff are still looking for it.
// `report` is the report being edited, or null when closed.
export default function EditLostReportDialog({ report, onSave, onClose }) {
  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const { fields, error } = readReportForm(form);

    if (error) {
      toast(error);
      return;
    }
    onSave({ ...fields, photo: await readPhotoField(form) });
  }

  return (
    <Dialog open={Boolean(report)} onClose={onClose}>
      {report && (
        <>
          <h3>Edit report: {report.name}</h3>
          <p className="sub">You can edit this until staff find a match.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="edit-name">Item name</label>
            <input id="edit-name" name="name" required maxLength={60} defaultValue={report.name} />

            <div className="two">
              <div>
                <label htmlFor="edit-cat">Category</label>
                <select id="edit-cat" name="cat" defaultValue={report.cat}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="edit-color">Color</label>
                <input id="edit-color" name="color" maxLength={30} defaultValue={report.color} />
              </div>
            </div>

            <label htmlFor="edit-building">Where you lost it</label>
            <select id="edit-building" name="building" defaultValue={report.building || 'UNSURE'}>
              {REPORT_BUILDINGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>

            <label htmlFor="edit-date">Date / time lost</label>
            <input
              id="edit-date"
              type="datetime-local"
              name="date"
              required
              max={toLocalInput(new Date())}
              defaultValue={report.date}
            />

            <label htmlFor="edit-desc">Description</label>
            <textarea id="edit-desc" name="desc" required maxLength={400} defaultValue={report.desc} />

            <PhotoPicker id="edit-photo" current={report.photo} />

            <div className="row">
              <button className="btn g">Save changes</button>
              <button type="button" className="btn l" onClick={onClose}>Cancel</button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
