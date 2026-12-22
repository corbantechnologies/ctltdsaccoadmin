"use client";

import toast, { Toaster, ToastBar } from "react-hot-toast";
import { X } from "lucide-react";

// Every toast gets a close button. Plain messages also time out on their
// own; confirmation toasts (duration Infinity) stay until answered or closed.
export default function AppToaster() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 4000,
        success: { duration: 3000 },
        error: { duration: 6000 },
        style: { fontSize: "13px", maxWidth: 440 },
      }}
    >
      {(t) => (
        <ToastBar toast={t}>
          {({ icon, message }) => (
            <>
              {icon}
              {message}
              {t.type !== "loading" && (
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => toast.dismiss(t.id)}
                  className="ml-1 shrink-0 rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </ToastBar>
      )}
    </Toaster>
  );
}
