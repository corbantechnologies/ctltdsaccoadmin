"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { endSession } from "@/lib/signout";
import { SACCO_CONFIG } from "@/lib/sacco-config";

// Signs the user out after a period with no activity (Settings: "Sign out
// after inactivity", 15 minutes when empty, 0 = never). One minute before,
// a warning with a countdown appears and the tab title changes, so someone
// who left the tab in the background notices. Activity in any tab of this
// portal counts, and signing out in one tab signs out the others.
const ACTIVITY_KEY = "idle:last-activity";
const SIGNOUT_KEY = "idle:signed-out";
const WARN_MS = 60 * 1000;
const EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"];

function idleMs() {
  const minutes = SACCO_CONFIG.idleSignoutMinutes;
  if (minutes === 0) return 0;
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 15) * 60 * 1000;
}

function readLast() {
  try {
    return Number(window.localStorage.getItem(ACTIVITY_KEY)) || Date.now();
  } catch {
    return Date.now();
  }
}

export default function IdleSignOut() {
  const { data: session, status } = useSession();
  const [secondsLeft, setSecondsLeft] = useState(null);
  const lastWrite = useRef(0);
  const done = useRef(false);
  const title = useRef("");

  const markActive = useCallback(() => {
    const now = Date.now();
    if (now - lastWrite.current < 5000) return; // at most every 5s
    lastWrite.current = now;
    try {
      window.localStorage.setItem(ACTIVITY_KEY, String(now));
    } catch {}
  }, []);

  const finish = useCallback(async () => {
    if (done.current) return;
    done.current = true;
    try {
      window.localStorage.setItem(SIGNOUT_KEY, String(Date.now()));
    } catch {}
    endSession(session?.user?.token, "/login?reason=idle");
  }, [session]);

  useEffect(() => {
    if (status !== "authenticated" || !idleMs()) return undefined;
    title.current = document.title;
    // Start the clock fresh on load.
    lastWrite.current = 0;
    markActive();

    const onStorage = (e) => {
      if (e.key === SIGNOUT_KEY && e.newValue) {
        done.current = true;
        signOut({ callbackUrl: "/login?reason=idle" });
      }
    };
    EVENTS.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));
    window.addEventListener("storage", onStorage);

    const timer = window.setInterval(() => {
      const left = readLast() + idleMs() - Date.now();
      if (left <= 0) {
        finish();
      } else if (left <= WARN_MS) {
        const s = Math.ceil(left / 1000);
        setSecondsLeft(s);
        document.title = `(${s}s) Signing out…`;
      } else {
        setSecondsLeft((prev) => {
          if (prev !== null) document.title = title.current;
          return null;
        });
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      EVENTS.forEach((ev) => window.removeEventListener(ev, markActive));
      window.removeEventListener("storage", onStorage);
      if (title.current) document.title = title.current;
    };
  }, [status, markActive, finish]);

  if (secondsLeft === null) return null;

  const stay = () => {
    lastWrite.current = 0;
    markActive();
    setSecondsLeft(null);
    document.title = title.current;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/40 p-4" role="alertdialog" aria-modal="true" aria-labelledby="idle-title">
      <div className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-5 shadow-xl">
        <h2 id="idle-title" className="text-base font-semibold text-stone-900">Are you still there?</h2>
        <p className="mt-1 text-sm text-stone-600">
          There has been no activity for a while. For your security you will be signed out in{" "}
          <span className="font-semibold tabular-nums text-stone-900">{secondsLeft}s</span>.
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={finish} className="h-8 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-700 hover:bg-stone-50">
            Sign out now
          </button>
          <button type="button" onClick={stay} autoFocus className="h-8 rounded-md bg-[var(--primary)] px-3 text-sm font-medium text-white hover:opacity-90">
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  );
}
