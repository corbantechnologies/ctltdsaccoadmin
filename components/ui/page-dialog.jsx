"use client";

// Same API as components/ui/dialog, but opens as a full page instead of a
// floating box. Used for every form with more than three fields (Dec 2026):
// swap the import from "@/components/ui/dialog" to "@/components/ui/page-dialog".
// Back (or Esc) closes it, just like the dialog did.

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/lib/utils";

function Dialog(props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger(props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogClose(props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// className from the old dialog (widths, max heights) is ignored: a page
// is always full size. Pass `wide` for tables or long grids.
function DialogContent({ children, wide = false, className, showCloseButton, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Content
        data-slot="page-dialog"
        className="fixed inset-0 z-50 overflow-y-auto bg-stone-50 focus:outline-none"
        {...props}
      >
        <div className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-stone-200 bg-white px-4 sm:px-6">
          <DialogPrimitive.Close className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900">
            <ArrowLeft className="h-4 w-4" /> Back
          </DialogPrimitive.Close>
        </div>
        <div className={cn("mx-auto w-full px-4 py-6 sm:px-6", wide ? "max-w-6xl" : "max-w-3xl")}>
          <div className="space-y-5 rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6">{children}</div>
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }) {
  return <div className={cn("flex flex-col gap-1 border-b border-stone-100 pb-4", className)} {...props} />;
}

function DialogFooter({ className, ...props }) {
  return <div className={cn("flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end", className)} {...props} />;
}

function DialogTitle({ className, ...props }) {
  return <DialogPrimitive.Title className={cn("text-xl font-semibold text-stone-900", className)} {...props} />;
}

function DialogDescription({ className, ...props }) {
  return <DialogPrimitive.Description className={cn("text-sm text-stone-500", className)} {...props} />;
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger };
