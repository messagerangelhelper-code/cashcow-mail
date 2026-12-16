// CashCow account: one email + password that works in every CashCow app.
// Uses the same Supabase sign-in project as ScamShield. These two values are
// public by design (the "publishable" key only allows sign-in, nothing else).
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://wbugdujmydwmzemccbiy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_4RYit1aVs5Egh3gJsx2bJA_m6Kje0ES";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

// A password-reset link signs the person in and lands here. Remember that from the very
// first moment (before any screen mounts), so every screen shows "Choose a new password".
let recoveryFlag = typeof window !== "undefined" && /type=recovery/.test(window.location.hash + window.location.search);
const recoveryListeners = new Set();
function setRecoveryFlag(v) {
  recoveryFlag = v;
  recoveryListeners.forEach((fn) => fn(v));
}
supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") setRecoveryFlag(true);
});

export function useAuth() {
  const [session, setSession] = useState(null);
  const [recovering, setRecovering] = useState(recoveryFlag);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    recoveryListeners.add(setRecovering);
    setRecovering(recoveryFlag);
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setRecoveryFlag(true);
    });
    return () => { data.subscription.unsubscribe(); recoveryListeners.delete(setRecovering); };
  }, []);

  return { ready, session, user: session?.user || null, recovering, setRecovering: setRecoveryFlag };
}

export async function currentToken() {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || "";
  } catch {
    return "";
  }
}
