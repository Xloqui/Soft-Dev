import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { onToast } from '../lib/toast.js';

// Shows messages sent with toast('...'). Rendered once in App.jsx.
export default function Toaster() {
  const [messages, setMessages] = useState([]);

  useEffect(() => onToast(text => {
    const id = Date.now() + Math.random();
    setMessages(list => [...list, { id, text }]);
    setTimeout(() => setMessages(list => list.filter(m => m.id !== id)), 3200);
  }), []);

  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {messages.map(m => (
          <motion.div
            key={m.id}
            layout
            className="toast"
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
          >
            {m.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
