"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import ChangePassword from "@/forms/member/ChangePassword";
import { useAccess } from "@/lib/access";
import { AREAS, formatDate } from "./parts";

/** Account settings for a staff user: who they are, what their role allows, password. */
export default function StaffAccount() {
  const { data } = useSession();
  const access = useAccess();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const user = data?.user || {};

  const rows = [
    ["Name", [user.first_name, user.last_name].filter(Boolean).join(" ")],
    ["Login ID", user.member_no],
    ["Email", user.email],
    ["Role", access.role],
    ["Job title", access.jobTitle],
    ["Access until", access.expiresOn ? formatDate(access.expiresOn) : "No end date"],
  ];

  return (
    <div className="w-full">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Account settings</h1>
          <p className="mt-1 text-sm text-stone-600">Your staff account. Your SACCO admin manages your role and access.</p>
        </div>
        <Button variant="outline" onClick={() => setPasswordOpen(true)} className="bg-white">
          <KeyRound className="h-4 w-4" /> Change password
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white shadow-sm">
          <p className="border-b border-stone-200 px-4 py-3 text-sm font-medium text-stone-900">Your details</p>
          <dl className="divide-y divide-stone-100 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex gap-4 px-4 py-2.5">
                <dt className="w-32 shrink-0 text-stone-500">{label}</dt>
                <dd className="min-w-0 break-words text-stone-900">{value || "–"}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white shadow-sm">
          <p className="border-b border-stone-200 px-4 py-3 text-sm font-medium text-stone-900">What your role allows</p>
          <ul className="divide-y divide-stone-100 text-sm">
            {AREAS.map((a) => {
              const level = access.can(a.key, "manage") && a.manage ? "View and change" : access.can(a.key) ? "View only" : "No access";
              return (
                <li key={a.key} className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <span className="text-stone-900">{a.label}</span>
                  <span className={level === "No access" ? "text-stone-400" : "text-stone-700"}>{level}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <ChangePassword isOpen={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}
