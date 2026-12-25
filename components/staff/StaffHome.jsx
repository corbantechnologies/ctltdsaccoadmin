"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { useAccess } from "@/lib/access";
import { AREAS, formatDate } from "./parts";
import ApprovalsCard from "@/components/approvals/ApprovalsCard";
import HowDoI from "@/components/general/HowDoI";

export default function StaffHome() {
  const { data } = useSession();
  const access = useAccess();
  const first = data?.user?.first_name || "";
  const areas = AREAS.filter((a) => access.can(a.key) && a.pages.length > 0);

  const daysLeft = access.expiresOn ? Math.ceil((new Date(access.expiresOn) - new Date()) / 86400000) : null;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-stone-900">Welcome{first ? `, ${first}` : ""}</h1>
        <p className="mt-1 text-sm text-stone-600">
          You&apos;re signed in as staff{access.role ? ` (${access.role})` : ""}. These are the parts of the portal your role opens.
        </p>
      </div>

      <div className="mb-4">
        <ApprovalsCard />
      </div>

      <div className="mb-4">
        <HowDoI />
      </div>

      {daysLeft !== null && daysLeft <= 14 && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your access ends on {formatDate(access.expiresOn)}. Ask your SACCO admin if you need longer.
        </p>
      )}

      {areas.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500 shadow-sm">
          Your role doesn&apos;t open any pages yet. Ask your SACCO admin to give you access.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {areas.map((a) => (
            <div key={a.key} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-stone-900">{a.label}</p>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                  {access.can(a.key, "manage") && a.manage ? "View and change" : "View only"}
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-500">{access.can(a.key, "manage") && a.manage ? a.manage : a.view}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                {a.pages.map((p) => (
                  <Link key={p.href} href={p.href} className="inline-flex items-center gap-1 text-sm font-medium text-[color-mix(in_srgb,var(--primary)_85%,black)] hover:underline">
                    {p.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
