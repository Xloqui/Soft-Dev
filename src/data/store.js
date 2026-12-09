// All app data and every action that changes it, stored in Supabase.
//
// loadData() reads everything the logged-in user is allowed to see and turns it into the same
// shape the pages used before (state.items, state.lost, state.claims, state.notes, state.accounts),
// so the pages didn't need to be rewritten. The database's access rules decide what each user
// gets back: students only ever receive found items staff matched to them.
//
// Every action is async and returns { ok: true } or { ok: false, error: '...' }.
// Actions that change several tables call the database functions in supabase/schema.sql.

import { supabase } from '../lib/supabase.js';
import { toLocalInput } from '../lib/lostReport.js';

const ms = value => (value ? new Date(value).getTime() : null);
const fail = (error, extra = {}) => ({ ok: false, error, ...extra });

// The username each building admin types on the login page.
const ADMIN_USERNAME = { GLE: 'gle', NGE: 'nge', ACAD: 'acad', CAMPUS: 'citu' };

/* ---------- photos (private Storage buckets) ---------- */

// Turns a photo from readPhoto() (a JPEG data URL) into bytes for upload.
function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Uploads a photo into `folder` of `bucket` and returns its path, e.g. "ACAD/9f1c….jpg".
async function uploadPhoto(bucket, folder, dataUrl) {
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, dataUrlToBytes(dataUrl), { contentType: 'image/jpeg' });
  if (error) throw new Error('The photo could not be uploaded. Try again or leave it out.');
  return path;
}

async function removePhoto(bucket, path) {
  if (path) await supabase.storage.from(bucket).remove([path]);
}

// Handles a photo field from a form: undefined = keep, '' = remove, data URL = replace.
// Returns the path to save (undefined = don't change the column).
async function nextPhotoPath(bucket, folder, photo, currentPath) {
  if (photo === undefined) return undefined;
  if (!photo) {
    await removePhoto(bucket, currentPath);
    return null;
  }
  const path = await uploadPhoto(bucket, folder, photo);
  await removePhoto(bucket, currentPath);
  return path;
}

// Private photos are shown through short-lived links. Gets them in one request per bucket.
async function signedUrls(bucket, paths) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {};
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 60 * 60);
  const urls = {};
  (data || []).forEach(d => { if (d.signedUrl) urls[d.path] = d.signedUrl; });
  return urls;
}

/* ---------- reading ---------- */

async function rows(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// The logged-in user's profile, as the `session` object the pages use.
export async function loadSession(user) {
  const { data: p, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error || !p) return null;

  const photo = p.photo_path ? (await signedUrls('avatars', [p.photo_path]))[p.photo_path] || '' : '';

  return {
    id: p.id,
    role: p.role,
    name: p.full_name,
    email: user.email,
    studentId: p.student_id || '',
    username: ADMIN_USERNAME[p.building] || '',
    building: p.building || undefined,
    photo,
    photoPath: p.photo_path || '',
  };
}

// Everything the logged-in user may see, in the shape the pages expect.
export async function loadData(session) {
  const isAdmin = session.role === 'admin';
  const [profiles, reports, found, secrets, matches, claims, questions, notes] = await Promise.all([
    rows(supabase.from('profiles').select('id, role, student_id, full_name, building, photo_path')),
    rows(supabase.from('lost_reports').select('*').order('created_at', { ascending: false })),
    rows(supabase.from('found_items').select('*').order('found_at', { ascending: false })),
    isAdmin ? rows(supabase.from('found_item_secrets').select('*')) : [],
    rows(supabase.from('matches').select('*')),
    rows(supabase.from('claims').select('*').order('created_at', { ascending: false })),
    rows(supabase.from('claim_questions').select('*').order('asked_at')),
    rows(supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(200)),
  ]);

  const [foundUrls, reportUrls, claimUrls, avatarUrls] = await Promise.all([
    signedUrls('found-photos', found.map(f => f.photo_path)),
    signedUrls('report-photos', reports.map(r => r.photo_path)),
    signedUrls('claim-photos', claims.map(c => c.proof_photo_path)),
    isAdmin ? signedUrls('avatars', profiles.map(p => p.photo_path)) : {},
  ]);

  const person = Object.fromEntries(profiles.map(p => [p.id, p]));
  const hidden = Object.fromEntries(secrets.map(s => [s.found_item_id, s.hidden_details]));

  const items = found.map(f => ({
    id: f.id,
    name: f.item_name,
    cat: f.category,
    color: f.color || '',
    loc: f.location,
    desc: f.description,
    hidden: hidden[f.id] || '',
    photo: foundUrls[f.photo_path] || '',
    photoPath: f.photo_path || '',
    building: f.building,
    date: ms(f.found_at),
    status: f.status,
    returnRecord: f.returned_at
      ? {
        date: ms(f.returned_at),
        releasedBy: f.released_by || '',
        receivedBy: person[f.received_by]?.full_name || '',
        receivedById: person[f.received_by]?.student_id || '',
      }
      : undefined,
  }));

  const lost = reports.map(r => {
    const mine = matches.filter(m => m.lost_report_id === r.id);
    return {
      id: r.id,
      ownerId: r.student_id,
      ownerName: person[r.student_id]?.full_name || 'Student',
      ownerStudentId: person[r.student_id]?.student_id || '',
      name: r.item_name,
      cat: r.category,
      color: r.color || '',
      building: r.building || 'UNSURE',
      date: toLocalInput(new Date(r.lost_at)),
      desc: r.description,
      photo: reportUrls[r.photo_path] || '',
      photoPath: r.photo_path || '',
      status: r.status,
      matched: mine.filter(m => m.status === 'active').map(m => m.found_item_id),
      rejectedItems: mine.filter(m => m.status === 'rejected').map(m => m.found_item_id),
      staffMsg: r.staff_message || '',
      notified: ms(r.notified_at),
      edited: ms(r.edited_at),
      reopened: ms(r.reopened_at),
      created: ms(r.created_at),
    };
  });

  const claimList = claims.map(c => ({
    id: c.id,
    itemId: c.found_item_id,
    ownerId: c.student_id,
    ownerName: person[c.student_id]?.full_name || 'Student',
    ownerStudentId: person[c.student_id]?.student_id || '',
    proof: c.proof,
    proofPhoto: claimUrls[c.proof_photo_path] || '',
    status: c.status,
    reason: c.reason || '',
    date: ms(c.created_at),
    decidedAt: ms(c.decided_at),
    questions: questions
      .filter(q => q.claim_id === c.id)
      .map(q => ({ id: q.id, question: q.question, askedAt: ms(q.asked_at), answer: q.answer || '', answeredAt: ms(q.answered_at) })),
  }));

  const noteList = notes.map(n => ({
    id: n.id,
    owner: n.recipient_id || `#staff:${n.recipient_building}`,
    text: n.message,
    date: ms(n.created_at),
    read: n.is_read,
  }));

  const accounts = profiles.map(p => ({
    id: p.id,
    role: p.role,
    name: p.full_name,
    studentId: p.student_id || '',
    photo: avatarUrls[p.photo_path] || '',
  }));

  return { items, lost, claims: claimList, notes: noteList, accounts };
}

/* ---------- actions ---------- */
// Each receives `ctx` = { session, state } first, then the same arguments the pages passed before.

// Database errors raised by our functions are already written for users; others get a general message.
function friendly(error) {
  const text = error?.message || '';
  if (/fetch|network/i.test(text)) return 'Can\'t reach the server. Check your internet connection and try again.';
  if (/row-level security|permission denied/i.test(text)) return 'You are not allowed to do that.';
  return text || 'Something went wrong. Please try again.';
}

async function call(fn, args) {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data;
}

export const actions = {
  async login(ctx, { role, id, pw }) {
    let email = (id || '').trim().toLowerCase();

    if (role === 'admin') {
      const { data } = await supabase.rpc('admin_email_for', { p_username: email });
      if (!data) return fail('Wrong username or password');
      email = data;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) {
      if (error.code === 'email_not_confirmed') {
        return fail('Please verify your email first. Check your school inbox for the link.', { unverified: true });
      }
      return fail(role === 'admin' ? 'Wrong username or password' : 'Wrong email or password');
    }

    const { data: profile } = await supabase.from('profiles').select('role, building').eq('id', data.user.id).maybeSingle();
    if (!profile || profile.role !== role) {
      await supabase.auth.signOut();
      return fail(role === 'admin'
        ? 'That is a student account. Use the student log in page.'
        : 'This is a staff account. Use the staff log in page (/staff-login).');
    }

    let waiting = 0;
    if (role === 'admin') {
      const { count } = await supabase.from('lost_reports').select('id', { count: 'exact', head: true }).eq('status', 'open');
      waiting = count || 0;
    }
    return { ok: true, building: profile.building, waiting, skipReload: true };
  },

  // Creates a STUDENT account. Supabase emails a verification link; they can log in after clicking it.
  async register(ctx, { email, studentId, name, pw, confirm }) {
    const mail = (email || '').trim().toLowerCase();
    const id = (studentId || '').trim();
    const fullName = (name || '').trim();

    const { data: setting } = await supabase.from('app_settings').select('value').eq('key', 'student_email_domain').maybeSingle();
    const domain = setting?.value || 'cit.edu';

    if (!mail.endsWith(`@${domain}`)) return fail(`Use your CIT-U school email (ending in @${domain})`);
    if (!/^[A-Za-z0-9-]{4,20}$/.test(id)) return fail('Enter your student ID (e.g. 2021-00001)');
    if (fullName.length < 2) return fail('Enter your full name');
    if ((pw || '').length < 6) return fail('Password must be at least 6 characters');
    if (pw !== confirm) return fail('Passwords do not match');

    const { data, error } = await supabase.auth.signUp({
      email: mail,
      password: pw,
      options: {
        data: { full_name: fullName, student_id: id },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      // The only sign-up check left for the database is the student ID being unique.
      if (/database error/i.test(error.message)) return fail('That student ID is already registered');
      if (/rate limit/i.test(error.message)) return fail('Too many sign-ups right now. Please wait a few minutes and try again.');
      return fail(friendly(error));
    }
    // Supabase hides whether an email exists; an empty identities list means it's already registered.
    if (data.user && data.user.identities?.length === 0) return fail('That email is already registered. Log in instead.');
    return { ok: true, email: mail, skipReload: true };
  },

  async resendVerification(ctx, email) {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: (email || '').trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    return error ? fail(friendly(error)) : { ok: true, skipReload: true };
  },

  // Emails a "reset your password" link. Students type their school email; staff type their
  // building username, and the link goes to the email that manages the staff accounts.
  async requestPasswordReset(ctx, { role, id }) {
    let email = (id || '').trim().toLowerCase();
    if (!email) return fail(role === 'admin' ? 'Enter your staff username' : 'Enter your school email');

    if (role === 'admin') {
      const { data } = await supabase.rpc('admin_email_for', { p_username: email });
      if (!data) return fail('No staff account has that username');
      email = data;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      if (/rate limit|security purposes/i.test(error.message)) {
        return fail('A reset email was sent just now. Wait a minute, then try again.');
      }
      return fail(friendly(error));
    }
    return { ok: true, skipReload: true };
  },

  // Saves a new password after the user opened the reset link (the link logged them in).
  async setNewPassword(ctx, { pw, confirm }) {
    if ((pw || '').length < 6) return fail('Password must be at least 6 characters');
    if (pw !== confirm) return fail('Passwords do not match');

    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      if (error.code === 'same_password') return fail('Choose a password different from your old one');
      return fail(friendly(error));
    }
    return { ok: true, skipReload: true };
  },

  async logout() {
    await supabase.auth.signOut();
    return { ok: true, skipReload: true };
  },

  async updateProfileName({ session }, name) {
    const fullName = (name || '').trim();
    if (fullName.length < 2) return fail('Enter your full name');
    const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', session.id);
    if (error) throw error;
    return { ok: true, reloadSession: true };
  },

  // photo: a data URL to set, or '' to remove.
  async updateProfilePhoto({ session }, photo) {
    const path = await nextPhotoPath('avatars', session.id, photo || '', session.photoPath);
    const { error } = await supabase.from('profiles').update({ photo_path: path }).eq('id', session.id);
    if (error) throw error;
    return { ok: true, reloadSession: true };
  },

  async changePassword({ session }, { current, pw, confirm }) {
    if ((pw || '').length < 6) return fail('New password must be at least 6 characters');
    if (pw !== confirm) return fail('New passwords do not match');
    if (pw === current) return fail('New password must be different from the current one');

    // Supabase doesn't ask for the current password, so check it by logging in with it.
    const check = await supabase.auth.signInWithPassword({ email: session.email, password: current });
    if (check.error) return fail('Your current password is wrong');

    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return fail(friendly(error));
    return { ok: true, skipReload: true };
  },

  async markNotesRead({ session }, mailbox) {
    let query = supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
    query = mailbox.startsWith('#staff:')
      ? query.eq('recipient_building', session.building)
      : query.eq('recipient_id', session.id);
    const { error } = await query;
    if (error) throw error;
    return { ok: true };
  },

  /* ----- student ----- */

  async addLostReport({ session }, fields) {
    const photoPath = fields.photo ? await uploadPhoto('report-photos', session.id, fields.photo) : null;
    const { error } = await supabase.from('lost_reports').insert({
      item_name: fields.name,
      category: fields.cat,
      color: fields.color || null,
      building: fields.building === 'UNSURE' ? null : fields.building,
      lost_at: new Date(fields.date).toISOString(),
      description: fields.desc,
      photo_path: photoPath,
    });
    if (error) {
      await removePhoto('report-photos', photoPath);
      throw error;
    }
    return { ok: true };
  },

  // Only allowed while the report is still "Waiting for staff" (the database checks this too).
  async updateLostReport({ session, state }, id, fields) {
    const report = state.lost.find(l => l.id === id);
    if (!report) return fail('Report not found');
    if (report.status !== 'open') return fail('Staff already found a match, so this report can no longer be edited');

    const changes = {
      item_name: fields.name,
      category: fields.cat,
      color: fields.color || null,
      building: fields.building === 'UNSURE' ? null : fields.building,
      lost_at: new Date(fields.date).toISOString(),
      description: fields.desc,
    };
    const photoPath = await nextPhotoPath('report-photos', session.id, fields.photo, report.photoPath);
    if (photoPath !== undefined) changes.photo_path = photoPath;

    const { data, error } = await supabase.from('lost_reports').update(changes).eq('id', id).select('id');
    if (error) throw error;
    if (!data.length) return fail('Staff already found a match, so this report can no longer be edited');
    return { ok: true };
  },

  async removeLostReport({ state }, id) {
    const report = state.lost.find(l => l.id === id);
    const { data, error } = await supabase.from('lost_reports').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data.length) return fail('This report has a claim in progress, so it can\'t be removed');
    await removePhoto('report-photos', report?.photoPath);
    return { ok: true };
  },

  async submitClaim({ session }, itemId, proof, proofPhoto) {
    const photoPath = proofPhoto ? await uploadPhoto('claim-photos', session.id, proofPhoto) : null;
    try {
      await call('submit_claim', { p_item_id: itemId, p_proof: proof, p_proof_photo_path: photoPath });
    } catch (error) {
      await removePhoto('claim-photos', photoPath);
      throw error;
    }
    return { ok: true };
  },

  async cancelClaim(ctx, claimId) {
    await call('cancel_claim', { p_claim_id: claimId });
    return { ok: true };
  },

  async answerClaimQuestion(ctx, claimId, answer) {
    await call('answer_claim_question', { p_claim_id: claimId, p_answer: answer });
    return { ok: true };
  },

  /* ----- staff ----- */

  async addFoundItem({ session }, fields) {
    if (!fields.name?.trim() || !fields.loc?.trim() || !fields.desc?.trim()) {
      return fail('Name, place and description cannot be empty');
    }
    const photoPath = fields.photo ? await uploadPhoto('found-photos', session.building, fields.photo) : null;
    const { data, error } = await supabase.from('found_items').insert({
      item_name: fields.name.trim(),
      category: fields.cat,
      color: (fields.color || '').trim() || null,
      location: fields.loc.trim(),
      description: fields.desc.trim(),
      photo_path: photoPath,
    }).select('id').single();
    if (error) {
      await removePhoto('found-photos', photoPath);
      throw error;
    }

    const hidden = (fields.hidden || '').trim();
    if (hidden) {
      const { error: secretError } = await supabase.from('found_item_secrets').insert({ found_item_id: data.id, hidden_details: hidden });
      if (secretError) throw secretError;
    }
    return { ok: true };
  },

  // fields.photo: undefined = keep the current photo, '' = remove it, a data URL = replace it.
  async updateFoundItem({ session, state }, itemId, fields) {
    const item = state.items.find(i => i.id === itemId && i.building === session.building);
    if (!item) return fail('You can only edit items from your own building');
    if (!fields.name.trim() || !fields.loc.trim() || !fields.desc.trim()) {
      return fail('Name, place and description cannot be empty');
    }

    const changes = {
      item_name: fields.name.trim(),
      category: fields.cat,
      color: (fields.color || '').trim() || null,
      location: fields.loc.trim(),
      description: fields.desc.trim(),
    };
    const photoPath = await nextPhotoPath('found-photos', session.building, fields.photo, item.photoPath);
    if (photoPath !== undefined) changes.photo_path = photoPath;

    const { error } = await supabase.from('found_items').update(changes).eq('id', itemId);
    if (error) throw error;

    const hidden = (fields.hidden || '').trim();
    const secret = hidden
      ? supabase.from('found_item_secrets').upsert({ found_item_id: itemId, hidden_details: hidden })
      : supabase.from('found_item_secrets').delete().eq('found_item_id', itemId);
    const { error: secretError } = await secret;
    if (secretError) throw secretError;
    return { ok: true };
  },

  // Staff can only switch an item between Available and Unclaimed here.
  // Claims and Returns handle the other statuses.
  async setItemStatus(ctx, itemId, status) {
    const { error } = await supabase.from('found_items').update({ status }).eq('id', itemId);
    if (error) throw error;
    return { ok: true };
  },

  async notifyMatch({ state }, lostId, itemIds, message) {
    await call('notify_match', { p_report_id: lostId, p_item_ids: itemIds, p_message: message || null });
    return { ok: true, studentName: state.lost.find(l => l.id === lostId)?.ownerName || 'The student' };
  },

  async askClaimQuestion(ctx, claimId, question) {
    if ((question || '').trim().length < 5) return fail('Type a question for the student');
    await call('ask_claim_question', { p_claim_id: claimId, p_question: question });
    return { ok: true };
  },

  async recordReturn(ctx, itemId, { releasedBy, idChecked = true }) {
    if (!(releasedBy || '').trim()) return fail('Enter your name');
    await call('record_return', { p_item_id: itemId, p_released_by: releasedBy, p_id_checked: idChecked });
    return { ok: true };
  },

  // `reason` is optional and only used when rejecting; the student sees it.
  async decideClaim(ctx, claimId, approve, reason = '') {
    await call('decide_claim', { p_claim_id: claimId, p_approve: approve, p_reason: reason || null });
    return { ok: true };
  },
};

export { friendly };
