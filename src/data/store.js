// All app data and every action that changes it.
//
// For now the data is saved in the browser's localStorage, so each browser has
// its own copy. When we add Supabase, only this file (and StoreProvider.jsx)
// should need to change. The pages call the same action names either way.
//
// Each action receives a copy of the state (`s`) and changes it directly.
// StoreProvider saves the result and re-renders the pages.

import { BUILDINGS } from './constants.js';
import { adminCanSee, buildingLabel, mailboxesFor, pickupOffice, staffMailbox } from '../lib/buildings.js';

// v2: building admins (data saved by older versions is not reused).
const STORAGE_KEY = 'clf-react-v2';
const DAY = 24 * 60 * 60 * 1000;

function sampleData() {
  const now = Date.now();

  return {
    // One admin account per building (demo password for all: admin123).
    accounts: [
      { id: 'gle', pw: 'admin123', role: 'admin', name: BUILDINGS.GLE.admin, building: 'GLE' },
      { id: 'nge', pw: 'admin123', role: 'admin', name: BUILDINGS.NGE.admin, building: 'NGE' },
      { id: 'acad', pw: 'admin123', role: 'admin', name: BUILDINGS.ACAD.admin, building: 'ACAD' },
      { id: 'citu', pw: 'admin123', role: 'admin', name: BUILDINGS.CAMPUS.admin, building: 'CAMPUS' },
    ],
    session: null,
    items: [
      {
        id: 1,
        name: 'Black backpack',
        desc: 'Black Jansport with a keychain of a small bear',
        hidden: 'Front pocket has a blue pen and a CIT-U parking receipt',
        cat: 'Bags',
        color: 'Black',
        loc: 'Library, 2nd floor',
        building: 'ACAD',
        date: now - 2 * DAY,
        status: 'available',
      },
      {
        id: 2,
        name: 'Wireless earbuds',
        desc: 'White case, scratched on the lid',
        hidden: 'Name "MJ" written in marker inside the case lid',
        cat: 'Electronics',
        color: 'White',
        loc: 'Cafeteria',
        building: 'CAMPUS',
        date: now - DAY,
        status: 'available',
      },
      {
        id: 3,
        name: 'Student ID',
        desc: 'ID card, name partly hidden by a sticker',
        hidden: 'Sticker is a yellow smiley; ID number ends in 042',
        cat: 'IDs & Cards',
        color: 'Blue',
        loc: 'Gym entrance',
        building: 'GLE',
        date: now - 4 * DAY,
        status: 'available',
      },
      {
        id: 4,
        name: 'Blue umbrella',
        desc: 'Folding umbrella with a white handle',
        hidden: 'Initials "KP" scratched on the handle',
        cat: 'Other',
        color: 'Blue',
        loc: 'NGE lobby',
        building: 'NGE',
        date: now - 3 * DAY,
        status: 'available',
      },
    ],
    lost: [],
    claims: [],
    notes: [],
    nextId: 10,
  };
}

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Ignore broken or missing data and start fresh.
  }
  return sampleData();
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked (e.g. private mode). The app still works until refresh.
  }
}

/* ---------- small helpers used by the actions ---------- */

function newId(s) {
  return s.nextId++;
}

function notify(s, owner, text) {
  s.notes.unshift({ id: newId(s), owner, text, date: Date.now(), read: false });
}

// Sends a notice about a student's report to the admin(s) who handle it.
function notifyAdmins(s, report, text) {
  mailboxesFor(report).forEach(mailbox => notify(s, mailbox, text));
}

// Staff may only change items from their own building.
function ownItem(s, itemId) {
  const item = s.items.find(i => i.id === itemId);
  return item && item.building === s.session.building ? item : null;
}

// After a student's claim is rejected, the matched item clearly isn't theirs, so their real item is still lost.
// Take the item off their report, remember it (so it isn't suggested again), and if nothing else is matched,
// put the report back on the waiting list. Returns true when the report was reopened.
function reopenAfterRejection(s, claim, item) {
  const report = s.lost.find(l => l.ownerId === claim.ownerId && (l.matched || []).includes(item.id));
  if (!report) return false;

  report.matched = report.matched.filter(id => id !== item.id);
  report.rejectedItems = [...new Set([...(report.rejectedItems || []), item.id])];
  if (report.matched.length) return false;

  report.status = 'open';
  report.reopened = Date.now();
  notifyAdmins(s, report, `${report.ownerName}'s request "${report.name}" is back to waiting for review: their claim for "${item.name}" was rejected.`);
  return true;
}

const BACK_ON_LIST = ' Your report is back on the waiting list, and staff will keep looking for your item.';

function where(item) {
  return `${item.loc}, ${buildingLabel(item.building)}`;
}

/* ---------- actions ---------- */

export const actions = {
  // Returns { ok: true } or { ok: false, error: '...' }.
 login(s, { role, id, pw }) {
    const userId = (id || '').trim().toLowerCase();
    const account = s.accounts.find(a => a.id === userId && a.role === role);

    if (!account || account.pw !== pw) {
      return { ok: false, error: 'Wrong ID or password' };
    }

    s.session = { id: account.id, role: account.role, name: account.name, photo: account.photo || '' };
    if (account.building) s.session.building = account.building;
    return { ok: true, building: account.building };
  },

  // Creates a STUDENT account. Staff accounts can't be registered here.
  register(s, { id, name, pw, confirm }) {
    const userId = (id || '').trim().toLowerCase();
    const fullName = (name || '').trim();

    if (!userId || !fullName) return { ok: false, error: 'Enter your student ID and full name' };
    if (!/^[a-z0-9._-]{3,}$/.test(userId)) {
      return { ok: false, error: 'ID must be 3+ characters (letters, numbers, . _ -)' };
    }
    if ((pw || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters' };
    if (pw !== confirm) return { ok: false, error: 'Passwords do not match' };
    if (s.accounts.some(a => a.id === userId)) {
      return { ok: false, error: 'That ID is already registered' };
    }

    s.accounts.push({ id: userId, pw, role: 'student', name: fullName });
    return { ok: true };
  },

  logout(s) {
    s.session = null;
  },

  // The logged-in user changes their display name.
  // Their name is also updated on their existing reports and claims, so staff see the new one.
  updateProfileName(s, name) {
    const fullName = (name || '').trim();
    if (fullName.length < 2) return { ok: false, error: 'Enter your full name' };

    const me = s.session;
    const account = s.accounts.find(a => a.id === me.id && a.role === me.role);
    if (!account) return { ok: false, error: 'Account not found' };

    account.name = fullName;
    me.name = fullName;
    s.lost.forEach(l => { if (l.ownerId === me.id) l.ownerName = fullName; });
    s.claims.forEach(c => { if (c.ownerId === me.id) c.ownerName = fullName; });
    return { ok: true };
  },

  // The logged-in user sets or removes their profile photo ('' removes it).
  // Staff see it when reviewing claims and handing over items, to check it's the right person.
  updateProfilePhoto(s, photo) {
    const me = s.session;
    const account = s.accounts.find(a => a.id === me.id && a.role === me.role);
    if (!account) return { ok: false, error: 'Account not found' };

    account.photo = photo || '';
    me.photo = account.photo;
    return { ok: true };
  },

  // The logged-in user changes their password (same rules as Register).
  changePassword(s, { current, pw, confirm }) {
    const me = s.session;
    const account = s.accounts.find(a => a.id === me.id && a.role === me.role);

    if (!account || account.pw !== current) return { ok: false, error: 'Your current password is wrong' };
    if ((pw || '').length < 6) return { ok: false, error: 'New password must be at least 6 characters' };
    if (pw !== confirm) return { ok: false, error: 'New passwords do not match' };
    if (pw === current) return { ok: false, error: 'New password must be different from the current one' };

    account.pw = pw;
    return { ok: true };
  },

  markNotesRead(s, mailbox) {
    s.notes.forEach(n => {
      if (n.owner === mailbox) n.read = true;
    });
  },

  /* ----- student ----- */

  addLostReport(s, fields) {
    const me = s.session;
    const report = {
      id: newId(s),
      ownerId: me.id,
      ownerName: me.name,
      name: fields.name,
      cat: fields.cat,
      color: fields.color,
      // Where it was lost: GLE / NGE / ACAD / CAMPUS, or UNSURE. The exact spot goes in the description.
      building: fields.building || 'UNSURE',
      date: fields.date,
      desc: fields.desc,
      photo: fields.photo || '',
      status: 'open',
      matched: [],
      created: Date.now(),
    };

    s.lost.unshift(report);
    notifyAdmins(s, report, `New request from ${me.name}: lost "${report.name}" (${report.cat}, ${buildingLabel(report.building)}).`);
  },

  // A student fixes their own report. Only allowed while it's still "Waiting for staff",
  // because once staff have matched it, changing the details could confuse the match.
  updateLostReport(s, id, fields) {
    const report = s.lost.find(l => l.id === id && l.ownerId === s.session.id);
    if (!report) return { ok: false, error: 'Report not found' };
    if (report.status !== 'open') {
      return { ok: false, error: 'Staff already found a match, so this report can no longer be edited' };
    }

    report.name = fields.name;
    report.cat = fields.cat;
    report.color = fields.color;
    report.building = fields.building || 'UNSURE';
    report.date = fields.date;
    report.desc = fields.desc;
    if (fields.photo !== undefined) report.photo = fields.photo;
    report.edited = Date.now();

    notifyAdmins(s, report, `${report.ownerName} updated their request: lost "${report.name}" (${report.cat}, ${buildingLabel(report.building)}).`);
    return { ok: true };
  },

  removeLostReport(s, id) {
    s.lost = s.lost.filter(l => !(l.id === id && l.ownerId === s.session.id));
  },

  submitClaim(s, itemId, proof, proofPhoto) {
    const me = s.session;
    const item = s.items.find(i => i.id === itemId);
    if (!item || item.status !== 'available') return { ok: false, error: 'This item can no longer be claimed' };

    // A student whose claim for this item was rejected can't keep guessing.
    if (s.claims.some(c => c.itemId === itemId && c.ownerId === me.id && c.status === 'rejected')) {
      return { ok: false, error: `Your claim for this item was already rejected. Contact ${pickupOffice(item.building)} if you have more proof.` };
    }

    s.claims.unshift({
      id: newId(s),
      itemId,
      ownerId: me.id,
      ownerName: me.name,
      proof,
      proofPhoto: proofPhoto || '',
      status: 'pending',
      date: Date.now(),
    });
    item.status = 'pending';
    notify(s, staffMailbox(item.building), `${me.name} submitted a claim for "${item.name}".`);
    return { ok: true };
  },

  // A student withdraws their own claim while it's still being reviewed.
  cancelClaim(s, claimId) {
    const me = s.session;
    const claim = s.claims.find(c => c.id === claimId && c.ownerId === me.id);
    if (!claim || claim.status !== 'pending') return { ok: false, error: 'This claim can no longer be cancelled' };

    const item = s.items.find(i => i.id === claim.itemId);
    claim.status = 'cancelled';
    claim.decidedAt = Date.now();
    if (item && item.status === 'pending') item.status = 'available';
    if (item) notify(s, staffMailbox(item.building), `${me.name} cancelled their claim for "${item.name}".`);
    return { ok: true };
  },

  /* ----- staff ----- */

  addFoundItem(s, fields) {
    s.items.unshift({
      id: newId(s),
      name: fields.name,
      cat: fields.cat,
      color: fields.color,
      loc: fields.loc,
      desc: fields.desc,
      // Staff-only details used to check a student's proof of ownership. Never show on student pages.
      hidden: (fields.hidden || '').trim(),
      photo: fields.photo || '',
      // Posted under the building of the admin who recorded it.
      building: s.session.building,
      date: Date.now(),
      status: 'available',
    });
  },

  // Staff fix the details of an item already posted.
  // `fields.photo`: undefined = keep the current photo, '' = remove it, a data URL = replace it.
  updateFoundItem(s, itemId, fields) {
    const item = ownItem(s, itemId);
    if (!item) return { ok: false, error: 'You can only edit items from your own building' };
    if (!fields.name.trim() || !fields.loc.trim() || !fields.desc.trim()) {
      return { ok: false, error: 'Name, place and description cannot be empty' };
    }

    item.name = fields.name.trim();
    item.cat = fields.cat;
    item.color = (fields.color || '').trim();
    item.loc = fields.loc.trim();
    item.desc = fields.desc.trim();
    item.hidden = (fields.hidden || '').trim();
    if (fields.photo !== undefined) item.photo = fields.photo;

    return { ok: true };
  },

  setItemStatus(s, itemId, status) {
    const item = ownItem(s, itemId);
    if (!item) return;
    item.status = status;

    if (status === 'returned') {
      const claim = s.claims.find(c => c.itemId === itemId && c.status === 'approved');
      if (claim) notify(s, claim.ownerId, `"${item.name}" has been recorded as returned to you.`);
    }
  },

  // Staff tick the found items that match a student's report and notify the student.
  notifyMatch(s, lostId, itemIds, message) {
    const report = s.lost.find(l => l.id === lostId);
    const picked = itemIds.map(id => ownItem(s, id)).filter(Boolean);

    if (!report || !adminCanSee(report, s.session.building)) return { ok: false, error: 'Report not found' };
    if (!picked.length) return { ok: false, error: 'Tick at least one found item that matches' };

    // Keep matches other buildings' admins made ("Not sure" reports are shared); replace only ours.
    const fromOtherBuildings = (report.matched || []).filter(id => {
      const other = s.items.find(i => i.id === id);
      return other && other.building !== s.session.building;
    });
    report.matched = [...fromOtherBuildings, ...picked.map(i => i.id)];
    report.status = 'matched';
    report.staffMsg = (message || '').trim();
    report.notified = Date.now();

    const names = picked.map(i => `"${i.name}" (${where(i)})`).join(', ');
    notify(
      s,
      report.ownerId,
      `Staff found a possible match for your lost "${report.name}": ${names}. You can claim it below.`
        + (report.staffMsg ? ` Staff note: ${report.staffMsg}` : ''),
    );
    return { ok: true, studentName: report.ownerName };
  },

  // Staff ask the student for more details before deciding on a claim. The claim stays pending.
  askClaimQuestion(s, claimId, question) {
    const claim = s.claims.find(c => c.id === claimId);
    const item = claim && ownItem(s, claim.itemId);
    const text = (question || '').trim();
    if (!claim || !item || claim.status !== 'pending') return { ok: false, error: 'This claim is no longer being reviewed' };
    if (text.length < 5) return { ok: false, error: 'Type a question for the student' };

    claim.questions = [...(claim.questions || []), { question: text, askedAt: Date.now(), answer: '', answeredAt: null }];
    notify(s, claim.ownerId, `Staff have a question about your claim for "${item.name}": ${text} Answer it under your report below.`);
    return { ok: true };
  },

  // The student answers the latest unanswered question on their own claim.
  answerClaimQuestion(s, claimId, answer) {
    const me = s.session;
    const claim = s.claims.find(c => c.id === claimId && c.ownerId === me.id);
    const text = (answer || '').trim();
    const open = claim && (claim.questions || []).find(q => !q.answer);
    if (!claim || claim.status !== 'pending' || !open) return { ok: false, error: 'There is no question to answer' };
    if (text.length < 3) return { ok: false, error: 'Type your answer' };

    open.answer = text;
    open.answeredAt = Date.now();
    const item = s.items.find(i => i.id === claim.itemId);
    if (item) notify(s, staffMailbox(item.building), `${me.name} answered your question about their claim for "${item.name}".`);
    return { ok: true };
  },

  // Staff hand an approved item to its owner. The building account is shared, so staff type their own name.
  recordReturn(s, itemId, { releasedBy }) {
    const item = ownItem(s, itemId);
    if (!item || item.status !== 'approved') return { ok: false, error: 'Only approved items can be returned' };
    if (!(releasedBy || '').trim()) return { ok: false, error: 'Enter your name' };

    const claim = s.claims.find(c => c.itemId === itemId && c.status === 'approved');
    item.status = 'returned';
    item.returnRecord = {
      date: Date.now(),
      releasedBy: releasedBy.trim(),
      receivedBy: claim ? claim.ownerName : '',
      receivedById: claim ? claim.ownerId : '',
    };
    if (claim) notify(s, claim.ownerId, `"${item.name}" has been recorded as returned to you.`);
    return { ok: true };
  },

  // `reason` is optional and only used when rejecting; the student sees it.
  decideClaim(s, claimId, approve, reason = '') {
    const claim = s.claims.find(c => c.id === claimId);
    const item = claim && ownItem(s, claim.itemId);
    if (!claim || !item) return;

    claim.status = approve ? 'approved' : 'rejected';
    claim.decidedAt = Date.now();
    if (!approve) claim.reason = reason.trim();

    if (approve) {
      item.status = 'approved';

      // Any other pending claims for the same item are rejected automatically.
      s.claims
        .filter(c => c.itemId === item.id && c.status === 'pending')
        .forEach(c => {
          c.status = 'rejected';
          c.decidedAt = Date.now();
          c.reason = 'Another student proved ownership of this item.';
          const reopened = reopenAfterRejection(s, c, item);
          notify(s, c.ownerId, `Your claim for "${item.name}" was rejected. Reason: ${c.reason}` + (reopened ? BACK_ON_LIST : ''));
        });

      notify(s, claim.ownerId, `Your claim for "${item.name}" was approved. Please pick it up at ${pickupOffice(item.building)} and bring your school ID.`);
    } else {
      item.status = 'available';
      const reopened = reopenAfterRejection(s, claim, item);
      notify(s, claim.ownerId, `Your claim for "${item.name}" was rejected.`
        + (claim.reason ? ` Reason: ${claim.reason}` : '')
        + (reopened ? BACK_ON_LIST : ` Contact ${pickupOffice(item.building)} if you have more proof.`));
    }
  },
};
