"use client";

import Link from "next/link";
import { UserCog } from "lucide-react";
import { STAFF_BASE, userTypeLabel } from "./parts";

/**
 * Shown on a member's page under their roles. A member can also be staff
 * ("Member and staff"): they keep their member account and get a role in
 * the admin portal. Staff access is given and removed on Staff & roles.
 */
export default function StaffAccessNote({ member, canManage = true }) {
  if (!member) return null;
  const type = member.user_type || "member";
  const isHybrid = type === "hybrid";
  const canGrant = canManage && type === "member" && member.is_member && !member.is_sacco_admin && !member.is_superuser;

  return (
    <div className="mt-3 rounded-md border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm">
      <div className="flex items-start gap-2">
        <UserCog className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
        <div className="min-w-0 space-y-1.5">
          <p className="font-medium text-stone-900">
            Staff access
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-normal ${isHybrid ? "bg-sky-50 text-sky-700" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}>
              {userTypeLabel(type)}
            </span>
          </p>
          {isHybrid ? (
            <p className="text-xs text-stone-600">
              Also staff{member.staff_role_name ? <> as <span className="font-medium text-stone-800">{member.staff_role_name}</span></> : null}. Like SACCO admins, they use the admin portal: their own records under &quot;Me&quot;, and staff work
              as the role allows.
            </p>
          ) : member.is_sacco_admin ? (
            <p className="text-xs text-stone-600">SACCO admins already see and change everything in the admin portal.</p>
          ) : (
            <p className="text-xs text-stone-600">
              A member who also works for the SACCO, such as a bookkeeper, can be given a staff role. They stay a member and get limited access to
              the admin portal.
            </p>
          )}
          {canManage && (
            <div className="flex flex-wrap gap-2">
              {canGrant && (
                <Link
                  href={`${STAFF_BASE}/grant?member_no=${encodeURIComponent(member.member_no)}`}
                  className="inline-flex items-center rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
                >
                  Give staff access
                </Link>
              )}
              {isHybrid && member.id && (
                <Link
                  href={`${STAFF_BASE}/${member.id}`}
                  className="inline-flex items-center rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
                >
                  Change role or remove access
                </Link>
              )}
              <Link href={`${STAFF_BASE}?tab=permissions`} className="inline-flex items-center px-1 py-1 text-xs text-stone-600 underline">
                What can each role do?
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
