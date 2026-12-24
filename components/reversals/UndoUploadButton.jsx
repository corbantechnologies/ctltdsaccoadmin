"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Undo2 } from "lucide-react";
import { confirmToast } from "@/lib/confirm-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ReversalResult from "@/components/reversals/ReversalResult";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { apiErrorMessage } from "@/lib/apiError";
import { undoUpload } from "@/services/reversals";

// Undo a whole upload, at any time: every deposit, fee payment and loan
// repayment it created is reversed (GL contra-entries, nothing deleted).
// Check first, then confirm. All or nothing.
export default function UndoUploadButton({ upload, onDone }) {
  const token = useAxiosAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [originalDates, setOriginalDates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const canUndo = upload?.undo?.can_undo || 0;

  if (!canUndo) {
    return upload?.undo?.already_reversed ? (
      <span className="text-xs text-stone-500">Undone: everything this upload created is reversed.</span>
    ) : null;
  }

  const send = (dryRun) =>
    undoUpload(upload.reference, { reason, dry_run: dryRun, use_original_dates: originalDates }, token);

  // Check only, or Undo: checks first, asks, then undoes.
  const run = async (dryRun) => {
    if (!reason.trim()) return toast.error("Give a reason.");
    setBusy(true);
    try {
      const check = await send(true);
      setResult(check);
      if (dryRun || check.problems?.length) {
        if (check.problems?.length) toast.error("Some transactions can't be reversed. See the list.");
        return;
      }
      setBusy(false);
      const ok = await confirmToast(`Undo ${check.count} transaction(s) from this upload?`, {
        title: "Undo upload?",
        confirmLabel: "Yes, undo",
        danger: true,
      });
      if (!ok) return;
      setBusy(true);
      const data = await send(false);
      setResult(data);
      if (data.applied) {
        toast.success(data.detail);
        onDone?.();
      }
    } catch (e) {
      setResult(e?.response?.data?.results ? e.response.data : null);
      toast.error(apiErrorMessage(e, "Could not undo this upload."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => { setResult(null); setOpen(true); }}>
        <Undo2 className="h-4 w-4 mr-2" /> Undo this upload
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Undo this upload</DialogTitle>
            <DialogDescription>
              Reverses the {canUndo} deposit(s), fee payment(s) or repayment(s) this upload created. Each gets a
              reversal entry in the GL and stays in the history marked Reversed. If any one can't be reversed,
              nothing changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="undo-reason">Reason</Label>
              <Textarea id="undo-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Wrong balance column uploaded" />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <Checkbox checked={originalDates} onCheckedChange={(v) => setOriginalDates(!!v)} className="mt-0.5" />
              <span>
                Date the reversals on the original transaction dates
                <span className="block text-xs text-stone-500">
                  Reports for that period then read as if the upload never happened. Untick to date them today.
                </span>
              </span>
            </label>
            <ReversalResult result={result} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => run(true)} disabled={busy}>
                Check only
              </Button>
              <Button size="sm" variant="destructive" onClick={() => run(false)} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Undo2 className="h-4 w-4 mr-2" />}
                {busy ? "Working..." : `Undo ${canUndo} transaction(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
