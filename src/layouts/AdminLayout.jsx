import AppShell from '../components/AppShell.jsx';
import { useStore } from '../data/storeContext.js';
import { staffMailbox } from '../lib/buildings.js';

// Menu around every admin/staff page.
export default function AdminLayout() {
  const { state, session } = useStore();
  const mailbox = staffMailbox(session.building);
  const unread = state.notes.filter(n => n.owner === mailbox && !n.read).length;

  const links = [
    { to: '/admin/found', label: 'Found items', short: 'Found', icon: 'tag' },
    { to: '/admin/requests', label: 'Student requests', short: 'Requests', icon: 'inbox', badge: unread },
    { to: '/admin/claims', label: 'Claims', short: 'Claims', icon: 'scale' },
    { to: '/admin/returns', label: 'Returns & unclaimed', short: 'Returns', icon: 'handover' },
    { to: '/admin/account', label: 'Account', short: 'Account', icon: 'settings' },
  ];

  return <AppShell links={links} />;
}
