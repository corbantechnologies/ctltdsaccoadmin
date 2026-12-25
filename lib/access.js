"use client";

// Who can open which admin page (Dec 2026).
//
// SACCO admins can open everything. Staff users (bookkeepers, auditors, ...)
// get a role with permissions such as "loans.view" or "savings.manage", and
// see only the pages for those areas. The API checks every request as well,
// so this only decides what the menu shows and which pages say "no access".

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { apiActions, setMemberViewOnPersonalPages } from "@/tools/axios";

const ANYONE = "anyone";
const ADMINS = "admins";

// Longest matching address wins.
const PAGE_AREAS = [
  ["/sacco-admin/dashboard", ANYONE],
  // Each item on it says whether this person can act; the API decides.
  ["/sacco-admin/approvals", ANYONE],
  ["/sacco-admin/settings", ANYONE], // own password
  ["/sacco-admin/guide", ANYONE],
  // The onboarding and setup hubs only link to other pages, which are
  // checked on their own. Member fields change SACCO settings: admins only.
  ["/sacco-admin/onboarding", ANYONE],
  ["/sacco-admin/setup", ANYONE],
  ["/sacco-admin/setup/member-fields", ADMINS],
  // Staff see whether it's on; the API decides who can start or close it.
  ["/sacco-admin/setup-mode", ANYONE],
  ["/sacco-admin/support", "support"],
  ["/sacco-admin/members", "members"],
  ["/sacco-admin/saving-accounts", "savings"],
  ["/sacco-admin/saving-deposits", "savings"],
  ["/sacco-admin/withdrawals", "savings"],
  ["/sacco-admin/payouts", "savings"],
  ["/sacco-admin/member-exits", "members"],
  ["/sacco-admin/setup/saving-types", "savings"],
  ["/sacco-admin/fee-payments", "fees"],
  ["/sacco-admin/setup/feetypes", "fees"],
  ["/sacco-admin/loans", "loans"],
  ["/sacco-admin/loan-applications", "loans"],
  ["/sacco-admin/loans/checkoff", "loans"],
  ["/sacco-admin/loans/repayments/upload", "loans"],
  ["/sacco-admin/setup/loan-products", "loans"],
  ["/sacco-admin/onboarding/loans", "loans"],
  ["/sacco-admin/accounting", "accounting"],
  ["/sacco-admin/setup/gl-accounts", "accounting"],
  ["/sacco-admin/setup/payment-accounts", "accounting"],
  ["/sacco-admin/transactions", "accounting"],
  ["/sacco-admin/uploads", "accounting"],
  ["/sacco-admin/reversals", "accounting"],
  ["/sacco-admin/reports", "reports"],
  ["/sacco-admin/insights", "reports"],
  // Everything else (SACCO profile, onboarding, platform setup, member
  // fields, staff & roles, the admin's own member pages) is for admins only.
];

export function areaForPath(pathname = "") {
  const match = PAGE_AREAS
    .filter(([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/"))
    .sort((a, b) => b[0].length - a[0].length)[0];
  return match ? match[1] : ADMINS;
}

export function hasPermission(permissions = [], area, action = "view") {
  if (permissions.includes("*")) return true;
  if (permissions.includes(`${area}.manage`)) return true;
  return action === "view" && permissions.includes(`${area}.view`);
}

export function canOpen(access, pathname) {
  if (!access.isStaff) return true;
  // A member who is also staff sees their own member pages here, since they
  // use this portal instead of the member portal.
  if (pathname === "/sacco-admin/personal" || pathname.startsWith("/sacco-admin/personal/")) return access.isMember;
  const area = areaForPath(pathname);
  if (area === ANYONE) return true;
  if (area === ADMINS) return false;
  return hasPermission(access.permissions, area, "view");
}

/**
 * The signed-in user's access. Staff permissions are refreshed from the API
 * every few minutes, so a role change applies without signing in again.
 */
export function useAccess() {
  const { data: session, status } = useSession();
  const user = session?.user || {};
  // "hybrid" is a member who is also staff: in this portal their role applies.
  const isStaff = user.user_type === "staff" || user.user_type === "hybrid";
  const isHybrid = user.user_type === "hybrid";
  setMemberViewOnPersonalPages(isHybrid);
  const token = user.token;

  const { data: fresh } = useQuery({
    queryKey: ["my-staff-access", token],
    queryFn: async () =>
      (await apiActions.get("/api/v1/auth/staff/me/", { headers: { Authorization: `Token ${token}` } })).data,
    enabled: isStaff && !!token,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  const permissions = (isStaff ? fresh?.permissions ?? user.permissions : ["*"]) || [];
  return {
    loading: status === "loading",
    isStaff,
    // Members who are also staff, and SACCO admins (who are members too).
    isMember: isHybrid || !isStaff,
    role: isStaff ? fresh?.staff_role ?? user.staff_role : null,
    jobTitle: isStaff ? fresh?.job_title ?? user.job_title : null,
    expiresOn: isStaff ? fresh?.staff_access_expires_on ?? user.staff_access_expires_on : null,
    permissions,
    can: (area, action = "view") => hasPermission(permissions, area, action),
  };
}
