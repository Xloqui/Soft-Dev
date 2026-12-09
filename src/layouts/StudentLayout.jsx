import AppShell from '../components/AppShell.jsx';
import { useStore } from '../data/storeContext.js';

// Menu around every student page.
// Note: there is deliberately NO page for browsing found items (professor's rule).
export default function StudentLayout() {
  const { state, session } = useStore();
  const unread = state.notes.filter(n => n.owner === session.id && !n.read).length;

  const links = [
    { to: '/student/report', label: 'Report lost item', short: 'Report', icon: 'report' },
    { to: '/student/reports', label: 'My reports & notices', short: 'My reports', icon: 'inbox', badge: unread },
    { to: '/student/profile', label: 'My profile', short: 'Profile', icon: 'user' },
  ];

  return <AppShell links={links} />;
}
