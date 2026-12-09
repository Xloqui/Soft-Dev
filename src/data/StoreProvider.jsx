import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isConfigured, supabase } from '../lib/supabase.js';
import { toast } from '../lib/toast.js';
import { actions, friendly, loadData, loadSession } from './store.js';
import { StoreContext } from './storeContext.js';

const EMPTY = { items: [], lost: [], claims: [], notes: [], accounts: [] };
const REFRESH_EVERY = 20 * 1000;

// Which email link brought the user here? (Checked before Supabase clears the URL.)
const arrivalHash = typeof window !== 'undefined' ? window.location.hash : '';
// "Verify your email" link from sign-up
let welcomePending = /type=signup/.test(arrivalHash);
// "Reset your password" link: it logs the user in so they can choose a new password
const arrivedToReset = /type=recovery/.test(arrivalHash);
// An expired or already-used link comes back with an error code instead
const linkError = new URLSearchParams(arrivalHash.slice(1)).get('error_code') || '';

// Holds the logged-in user and the data they can see, and gives every page access through useStore().
export default function StoreProvider({ children }) {
  const [ready, setReady] = useState(!isConfigured);
  const [session, setSession] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [resetting, setResetting] = useState(arrivedToReset);
  const latest = useRef({ session: null, state: EMPTY });
  const loadedUser = useRef(null);

  const refresh = useCallback(async () => {
    const current = latest.current.session;
    if (!current) return;
    try {
      const next = await loadData(current);
      if (latest.current.session?.id !== current.id) return;   // logged out meanwhile
      latest.current.state = next;
      setData(next);
    } catch (error) {
      toast(friendly(error));
    }
  }, []);

  // Loads the profile + data of the Supabase user (or clears everything when logged out).
  const applyUser = useCallback(async user => {
    if (!user) {
      loadedUser.current = null;
      latest.current = { session: null, state: EMPTY };
      setSession(null);
      setData(EMPTY);
      setReady(true);
      return;
    }
    loadedUser.current = user.id;
    const next = await loadSession(user);
    if (!next) {
      // No profile (should not happen): don't leave a half-logged-in user.
      await supabase.auth.signOut();
      return;
    }
    latest.current.session = next;
    await refresh();
    setSession(next);
    setReady(true);
    if (welcomePending) {
      welcomePending = false;
      setTimeout(() => toast('Email verified. Welcome!'), 100);   // after the page has shown
    }
  }, [refresh]);

  useEffect(() => {
    if (!isConfigured) return undefined;

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (loadedUser.current !== (s?.user.id ?? null) || !s) applyUser(s?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      // Run outside Supabase's callback (calling Supabase inside it can lock up).
      setTimeout(() => {
        if (event === 'PASSWORD_RECOVERY') setResetting(true);
        if (event === 'SIGNED_OUT') {
          setResetting(false);
          applyUser(null);
        }
        else if (s && loadedUser.current !== s.user.id) applyUser(s.user);
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, [applyUser]);

  // Pick up changes other people made (e.g. staff matching a report): every 20 s and when the tab is reopened.
  useEffect(() => {
    if (!session) return undefined;
    const timer = setInterval(refresh, REFRESH_EVERY);
    const onFocus = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [session, refresh]);

  // Every action: run it, turn errors into a message, then reload the data so every page is up to date.
  const act = useMemo(() => {
    const bound = {};
    Object.entries(actions).forEach(([name, fn]) => {
      bound[name] = async (...args) => {
        let result;
        try {
          result = await fn(latest.current, ...args);
        } catch (error) {
          return { ok: false, error: friendly(error) };
        }
        if (!result.ok) return result;

        if (name === 'login') {
          const { data: { user } } = await supabase.auth.getUser();
          await applyUser(user);
        } else if (result.reloadSession) {
          const { data: { user } } = await supabase.auth.getUser();
          const next = await loadSession(user);
          latest.current.session = next;
          setSession(next);
          await refresh();
        } else if (!result.skipReload) {
          await refresh();
        }
        return result;
      };
    });
    return bound;
  }, [refresh, applyUser]);

  const value = useMemo(
    () => ({
      state: { ...data, session },
      session,
      act,
      ready,
      configured: isConfigured,
      // Password reset: `active` while the user came from a reset link and hasn't saved a new password yet
      reset: { active: resetting, linkError, done: () => setResetting(false) },
    }),
    [data, session, act, ready, resetting],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
