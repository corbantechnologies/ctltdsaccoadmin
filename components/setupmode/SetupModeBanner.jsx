"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wrench } from "lucide-react";
import { useSetupMode } from "@/hooks/setupmode/actions";

/** A strip on every page while setup mode is on, so nobody forgets it. */
export default function SetupModeBanner({ href }) {
  const pathname = usePathname() || "";
  const { data } = useSetupMode();
  if (!data?.on || pathname.startsWith(href)) return null;
  const s = data.session || {};
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 print:hidden">
      <Wrench className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="font-medium">Setup mode is on</span>
        {s.purpose ? <> · {s.purpose}</> : null}
        <span className="text-amber-800"> · Automatic member emails are paused.</span>
      </span>
      <Link href={href} className="shrink-0 font-medium underline underline-offset-2 hover:text-amber-950">
        Manage
      </Link>
    </div>
  );
}
