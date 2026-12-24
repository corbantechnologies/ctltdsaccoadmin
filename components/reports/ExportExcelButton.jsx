"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { exportReportToExcel } from "@/lib/exportReport";
import { SACCO_CONFIG } from "@/lib/sacco-config";

// "Excel" button for a report card: exports what targetRef shows.
export default function ExportExcelButton({ targetRef, title, subtitle, fileName }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!targetRef?.current) return;
    setBusy(true);
    try {
      await exportReportToExcel({
        container: targetRef.current,
        title,
        subtitle,
        saccoName: SACCO_CONFIG?.name,
        fileName,
      });
    } catch (e) {
      toast.error("Could not export this report.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button type="button" size="sm" variant="outline" onClick={run} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FileSpreadsheet className="h-4 w-4 mr-1.5" />}
      Excel
    </Button>
  );
}
