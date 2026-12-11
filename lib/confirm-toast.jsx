"use client";

import { useState } from "react";
import toast from "react-hot-toast";

// In-app replacements for window.confirm / window.prompt, shown with
// react-hot-toast. Both return a Promise, so call sites stay one line:
//   if (!(await confirmToast("Delete this?", { danger: true }))) return;
//   const reason = await promptToast("Why?"); // null when cancelled

const box =
  "pointer-events-auto w-[min(92vw,26rem)] rounded-md border border-stone-200 bg-white p-4 shadow-lg";
const btn =
  "inline-flex h-8 items-center rounded-md px-3 text-sm font-medium transition-colors disabled:opacity-50";
const cancelBtn = `${btn} border border-stone-200 bg-white text-stone-700 hover:bg-stone-50`;
const okBtn = (danger) =>
  `${btn} text-white ${danger ? "bg-red-600 hover:bg-red-700" : "bg-stone-900 hover:bg-stone-800"}`;

export function confirmToast(
  message,
  { title, confirmLabel = "Yes, continue", cancelLabel = "Cancel", danger = false } = {}
) {
  return new Promise((resolve) => {
    toast.custom(
      (t) => (
        <div className={box} role="alertdialog" aria-modal="false">
          {title && <p className="mb-1 text-sm font-semibold text-stone-900">{title}</p>}
          <p className="text-sm text-stone-700">{message}</p>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              className={cancelBtn}
              onClick={() => {
                toast.dismiss(t.id);
                resolve(false);
              }}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              autoFocus
              className={okBtn(danger)}
              onClick={() => {
                toast.dismiss(t.id);
                resolve(true);
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      ),
      { duration: Infinity, position: "top-center" }
    );
  });
}

function PromptBody({ t, message, title, placeholder, confirmLabel, cancelLabel, required, resolve }) {
  const [value, setValue] = useState("");
  const done = (result) => {
    toast.dismiss(t.id);
    resolve(result);
  };
  const disabled = required && !value.trim();
  return (
    <form
      className={box}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) done(value.trim());
      }}
    >
      {title && <p className="mb-1 text-sm font-semibold text-stone-900">{title}</p>}
      <p className="text-sm text-stone-700">{message}</p>
      <textarea
        autoFocus
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        className="mt-2 w-full rounded-md border border-stone-200 px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
      />
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className={cancelBtn} onClick={() => done(null)}>
          {cancelLabel}
        </button>
        <button type="submit" disabled={disabled} className={okBtn(false)}>
          {confirmLabel}
        </button>
      </div>
    </form>
  );
}

export function promptToast(
  message,
  { title, placeholder = "", confirmLabel = "Continue", cancelLabel = "Cancel", required = true } = {}
) {
  return new Promise((resolve) => {
    toast.custom(
      (t) => (
        <PromptBody
          t={t}
          message={message}
          title={title}
          placeholder={placeholder}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          required={required}
          resolve={resolve}
        />
      ),
      { duration: Infinity, position: "top-center" }
    );
  });
}
