import { motion } from 'motion/react';
import { buildingLabel } from '../lib/buildings.js';
import { formatDate } from '../lib/helpers.js';
import StatusPill from './StatusPill.jsx';
import ZoomPhoto from './ZoomPhoto.jsx';

// One of the student's own lost item reports.
// `stage` is { status, label, locked } from lib/reportStage.js.
// `children` is shown between the details and the bottom row (e.g. staff matches).
// `onEdit` is optional: the Edit button only shows while the report is still waiting for staff.
export default function LostReportCard({ report, stage, onRemove, onEdit, children }) {
  return (
    <motion.div
      layout="position"
      className="card report-card"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="report-head">
        <ZoomPhoto className="thumb" src={report.photo} alt={report.name} />
        <h3>{report.name}</h3>
      </div>
      <p>
        {report.desc}
        <br />
        {report.cat}{report.color ? ` · ${report.color}` : ''} · lost in: {buildingLabel(report.building)} · {formatDate(report.date)}
        {report.edited && <> · edited {formatDate(report.edited)}</>}
      </p>
      {children}
      <div className="row">
        <StatusPill status={stage.status}>{stage.label}</StatusPill>
        {onEdit && report.status === 'open' && (
          <button type="button" className="btn l" onClick={() => onEdit(report)}>
            Edit
          </button>
        )}
        {!stage.locked && (
          <button type="button" className="btn l" onClick={() => onRemove(report)}>
            Remove report
          </button>
        )}
      </div>
    </motion.div>
  );
}
