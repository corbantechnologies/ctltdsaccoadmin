"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Search, UserCheck } from "lucide-react";

import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchRoles } from "@/hooks/staff/actions";
import { grantStaffAccess, previewGrant } from "@/services/staff";
import { STAFF_BASE, errorText, inputClass, labelClass, permissionSummary } from "./parts";

/**
 * Give a member a staff role while they stay a member. Their savings, loans
 * and fees don't change. Like SACCO admins, they then use the admin portal
 * only: their own records under "Me", staff work as the role allows.
 */
export default function GrantAccess() {
  const router = useRouter();
  const token = useAxiosAuth();
  const queryClient = useQueryClient();
  const search = useSearchParams();
  const { data: roles = [] } = useFetchRoles();
  const [memberNo, setMemberNo] = useState(search.get("member_no") || "");
  const [preview, setPreview] = useState(null);
  const [looking, setLooking] = useState(false);
  const [role, setRole] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [expires, setExpires] = useState("");
  const [saving, setSaving] = useState(false);
  const chosen = roles.find((r) => r.id === role);

  const check = async (no) => {
    setLooking(true);
    setPreview(null);
    try {
      setPreview(await previewGrant(no.trim(), token));
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setLooking(false);
    }
  };

  const tokenReady = !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);
  const fromMember = search.get("member_no");
  useEffect(() => {
    if (fromMember && tokenReady) check(fromMember);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromMember, tokenReady]);

  const grant = async () => {
    if (!role) return toast.error("Choose a role.");
    setSaving(true);
    try {
      const staff = await grantStaffAccess(
        { member_no: preview.member_no, staff_role: role, job_title: jobTitle || null, staff_access_expires_on: expires || null },
        token
      );
      toast.success(`${staff.first_name} now has staff access. They sign in to the admin portal with ${staff.member_no} and their current password.`);
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      queryClient.invalidateQueries({ queryKey: ["staff-roles"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["member"] });
      router.push(`${STAFF_BASE}/${staff.id}`);
    } catch (err) {
      toast.error(errorText(err));
      setSaving(false);
    }
  };

  return (
    <SubPage
      backHref={STAFF_BASE}
      backLabel="Staff & roles"
      title="Give a member staff access"
      description="For a member who also works for the SACCO, such as a bookkeeper who saves with it. They stay a member."
      icon={UserCheck}
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <form onSubmit={(e) => { e.preventDefault(); check(memberNo); }} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <label className="block">
              <span className={labelClass}>Member number</span>
              <div className="flex gap-2">
                <input required value={memberNo} onChange={(e) => setMemberNo(e.target.value)} className={`${inputClass} font-mono`} placeholder="For example: SMS260123" />
                <Button type="submit" variant="outline" className="bg-white" disabled={looking}><Search className="h-4 w-4" /> {looking ? "Checking..." : "Check"}</Button>
              </div>
            </label>
          </form>

          {preview && (
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <p className="font-medium text-stone-900">{preview.name}</p>
              <p className="text-sm text-stone-500">{preview.member_no}{preview.email ? ` · ${preview.email}` : ""}</p>

              {preview.can_grant ? (
                <>
                  <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-stone-700">
                    <li>They stay a member. Their savings, loans and fees don&apos;t change.</li>
                    <li>Like SACCO admins, they use the admin portal from now on. Signing in to the member portal sends them there.</li>
                    <li>Their own savings and loans are under &quot;Me&quot;. Staff work is limited to what the role allows. Same member number and password.</li>
                    <li>You can take staff access away at any time, and they stay a member.</li>
                  </ul>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className={labelClass}>Role</span>
                      <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
                        <option value="">Choose a role</option>
                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className={labelClass}>Job title (optional)</span>
                      <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputClass} placeholder="For example: Bookkeeper" />
                    </label>
                    <label className="block">
                      <span className={labelClass}>Access ends (optional)</span>
                      <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={inputClass} />
                    </label>
                  </div>
                  {chosen && (
                    <div className="mt-4 rounded-md bg-stone-50 px-3 py-2.5 text-sm text-stone-700">
                      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-stone-500">{chosen.name} can</p>
                      <div className="flex flex-wrap gap-1">
                        {permissionSummary(chosen.permissions).map((p) => <span key={p} className="rounded-full bg-white px-2 py-0.5 text-xs ring-1 ring-stone-200">{p}</span>)}
                      </div>
                    </div>
                  )}
                  <div className="mt-4">
                    <Button onClick={grant} disabled={saving}>{saving ? "Saving..." : "Give staff access"}</Button>
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                  <p className="font-medium">Staff access can&apos;t be given</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {preview.blockers.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="self-start rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600 sm:p-5">
          <p className="font-medium text-stone-800">Three kinds of account</p>
          <ul className="mt-2 space-y-2">
            <li><span className="font-medium text-stone-800">Member:</span> uses the member portal only.</li>
            <li><span className="font-medium text-stone-800">Member and staff:</span> a member who also works for the SACCO. Admin portal only: own records under &quot;Me&quot;, staff work by role. Use this page.</li>
            <li><span className="font-medium text-stone-800">Staff only:</span> works for the SACCO but doesn&apos;t save with it, such as an external auditor or a Corban onboarding helper. <Link href={`${STAFF_BASE}/new`} className="underline">Add staff</Link>.</li>
          </ul>
          <p className="mt-3">
            Not sure what a role allows? See the <Link href={`${STAFF_BASE}?tab=permissions`} className="underline">list of permissions</Link>.
          </p>
        </div>
      </div>
    </SubPage>
  );
}
