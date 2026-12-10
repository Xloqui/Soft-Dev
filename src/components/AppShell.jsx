import { motion } from 'motion/react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { SEAL } from '../data/constants.js';
import { useStore } from '../data/storeContext.js';
import { buildingLabel } from '../lib/buildings.js';
import { toast } from '../lib/toast.js';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import WildcatRoar from './WildcatRoar.jsx';

// The frame around every logged-in page.
// Computer: maroon menu on the left. Phone: title bar on top and the menu at the bottom.
// `links` is a list of { to, label, short, icon, badge }.
export default function AppShell({ links }) {
  const { session, act } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const who = session.role === 'student' ? 'Student' : `Staff, ${buildingLabel(session.building)}`;

  async function logout() {
    const loginPage = session.role === 'admin' ? '/staff-login' : '/login';
    await act.logout();
    navigate(loginPage);
    toast('Logged out');
  }

  // One menu, drawn twice: `short` labels and a different sliding highlight for the phone menu.
  const menu = (variant) => links.map(link => (
    <NavLink key={link.to} to={link.to} className="nav-link">
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={`nav-highlight-${variant}`}
              className="nav-highlight"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <Icon name={link.icon} />
          <span className="nav-label">{variant === 'bottom' ? link.short : link.label}</span>
          {link.badge > 0 && (
            <motion.span
              key={link.badge}
              className="nav-badge"
              initial={{ scale: 0.4 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              aria-label={`${link.badge} unread`}
            >
              {link.badge}
            </motion.span>
          )}
        </>
      )}
    </NavLink>
  ));

  return (
    <div className="shell">
      <aside className="side">
        <div className="side-brand">
          <img src={SEAL} alt="" />
          <div>
            <b>Lost and Found</b>
            <span>CIT-U</span>
          </div>
        </div>

        <nav className="side-nav" aria-label="Main menu">{menu('side')}</nav>

        <div className="side-me">
          <Avatar name={session.name} photo={session.photo} size={40} />
          <div className="side-me-text">
            <b>{session.name}</b>
            <span>{who}</span>
          </div>
          <button type="button" className="icon-btn" onClick={logout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <header className="topbar">
        <img src={SEAL} alt="" />
        <div>
          <b>Lost and Found</b>
          <span>{who}</span>
        </div>
        <button type="button" className="icon-btn" onClick={logout} aria-label="Log out">
          <Icon name="logout" />
        </button>
      </header>

      <main className="content">
        {/* key={pathname}: each page eases in when you open it */}
        <motion.div
          key={pathname}
          className="page"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>

      <nav className="bottom-nav" aria-label="Main menu">{menu('bottom')}</nav>

      {/* Roaring wildcat watermark, outside the sidebar so phones show it too */}
      <div className="side-mascot" aria-hidden="true">
        <WildcatRoar />
      </div>
    </div>
  );
}
