"use client";

import { Sparkles } from "lucide-react";
import { SACCO_CONFIG } from "@/lib/sacco-config";

// Smart insights can be switched off per SACCO (superuser: SACCO Settings >
// Features > Smart insights). The menu item is hidden then; a bookmarked
// page shows this note instead.
export default function InsightsLayout({ children }) {
  if (SACCO_CONFIG.enableInsights) return children;
  return (
    <div className="mx-auto max-w-lg space-y-2 rounded-lg border border-stone-200 bg-white p-6 text-center shadow-sm">
      <Sparkles className="mx-auto size-6 text-stone-400" />
      <h1 className="text-base font-semibold text-stone-900">Smart insights are switched off</h1>
      <p className="text-sm text-stone-500">
        This SACCO has turned off the Insights tools. A superuser can switch them on in SACCO Settings &gt; Features.
      </p>
    </div>
  );
}
