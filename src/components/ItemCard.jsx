import { motion } from 'motion/react';
import { ITEM_STATUS } from '../data/constants.js';
import { formatDate } from '../lib/helpers.js';
import Icon, { CategoryIcon } from './Icon.jsx';
import StatusPill from './StatusPill.jsx';
import ZoomPhoto from './ZoomPhoto.jsx';

// A found item card. STAFF PAGES ONLY: students must never see the found-item list.
// `children` are extra buttons/controls shown next to the status.
export default function ItemCard({ item, children }) {
  return (
    <motion.div
      layout="position"
      className="card item-card"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
    >
      <div className="ph">
        {item.photo ? <ZoomPhoto src={item.photo} alt={item.name} /> : <CategoryIcon cat={item.cat} size={44} />}
      </div>
      <h3>{item.name}</h3>
      <p>{item.desc}</p>
      <p>
        {item.cat} · {item.color || '—'}
        <br />
        Found at {item.loc} · {formatDate(item.date)}
      </p>
      {item.hidden && (
        <div className="note hidden-details">
          <b><Icon name="lock" size={15} /> Hidden (staff only):</b> {item.hidden}
        </div>
      )}
      <div className="row">
        <StatusPill status={item.status}>{ITEM_STATUS[item.status]}</StatusPill>
        {children}
      </div>
    </motion.div>
  );
}
