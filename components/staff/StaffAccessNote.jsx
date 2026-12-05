"use client";

import Link from "next/link";
import { UserCog } from "lucide-react";
import { STAFF_BASE } from "./parts";

/**
 * Shown on a member's page under their roles. Staff (bookkeepers, auditors,
 * Corban onboarding helpers) are a separate kind of account, so the role
 * checkboxes can't make someone staff. This points to the right place.
 */
export default function StaffAccessNote({ member, canManage = true }) {
  if (!member) return null;
  const blocked = member.is_superuser;
  return (
    <div className="mt-3 rounded-md border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm">
      <div className="flex items-start gap-2">
        <UserCog className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
        <div className="min-w-0 space-y-1">
          <p className="font-medium text-stone-900">Staff access</p>
          <p className="text-xs text-stone-600">
            Bookkeepers, auditors and Corban onboarding helpers are staff, not members. Staff sign in to the admin portal and see only what
            their role allows. Set them up under <Link href={STAFF_BASE} className="underline">Staff &amp; roles</Link>.
          </p>
          {canManage && !blocked && (
            <Link
              href={`${STAFF_BASE}/convert?member_no=${encodeURIComponent(member.member_no)}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
            >
              Make this person staff
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
