import { motion } from 'motion/react';
import Brand from './Brand.jsx';
import WildcatRoar from './WildcatRoar.jsx';

// The four steps of getting something back, shown as lost-and-found tags on the login
// and register pages. They describe the process only: students never see found items.
const STEPS = [
  { title: 'Report it', text: 'Tell us what you lost and roughly where.', drop: 36 },
  { title: 'Staff check', text: 'Building staff compare it with what was turned in.', drop: 104 },
  { title: 'Prove it’s yours', text: 'Answer a detail only the owner would know.', drop: 58 },
  { title: 'Pick it up', text: 'Bring your school ID to that building’s office.', drop: 132 },
];

const STUDENT_TEXT = 'Report it here. Staff at the GLE, NGE and ACAD buildings and the main office check '
  + 'what’s been turned in and message you when something matches.';

// Two-panel page for the log in, register and password pages: the tags on the left, the form on the right.
// `heading` and `text` change the words under the tags (the staff log in page uses its own).
export default function AuthLayout({ heading = 'Lost something on campus?', text = STUDENT_TEXT, children }) {
  return (
    <div className="auth">
      <section className="auth-hero" aria-labelledby="auth-hero-title">
        <div className="tag-rail" aria-hidden="true" />
        <ol className="tags">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              className="tag-hang"
              style={{ '--drop': `${step.drop}px`, '--sway-delay': `${-i * 1.7}s` }}
              initial={{ y: -260, rotate: i % 2 ? 10 : -10, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 120, damping: 11, mass: 0.9, delay: 0.15 + i * 0.12 }}
              whileHover={{ rotate: [0, 7, -5, 3, 0], transition: { duration: 0.9 } }}
            >
              <div className="tag-swing">
                <span className="tag-string" />
                <div className="tag">
                  <span className="tag-step">{i + 1}</span>
                  <b>{step.title}</b>
                  <p>{step.text}</p>
                </div>
              </div>
            </motion.li>
          ))}
        </ol>

        <div className="auth-mascot">
          <WildcatRoar />
        </div>

        <motion.div
          className="auth-copy"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 id="auth-hero-title">{heading}</h1>
          <p>{text}</p>
        </motion.div>
      </section>

      <section className="auth-panel">
        <motion.div
          className="auth-form"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <Brand />
          {children}
        </motion.div>
      </section>
    </div>
  );
}