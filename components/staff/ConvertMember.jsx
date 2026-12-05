"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Repeat, Search } from "lucide-react";

import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchRoles } from "@/hooks/staff/actions";
import { convertMember, previewConvert } from "@/services/staff";
import { STAFF_BASE, errorText, inputClass, labelClass } from "./parts";

/**
 * For someone (often a bookkeeper) who was onboarded as a member by mistake.
 * Only accounts with no money history can be turned into staff.
 */
export default function ConvertMember() {
  const router = useRouter();
  const token = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: roles = [] } = useFetchRoles();
  const search = useSearchParams();
  const [memberNo, setMemberNo] = useState(search.get("member_no") || "");
  const [preview, setPreview] = useState(null);
  const [looking, setLooking] = useState(false);
  const [role, setRole] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [expires, setExpires] = useState("");
  const [saving, setSaving] = useState(false);

  const check = async (no) => {
    setLooking(true);
    setPreview(null);
    try {
      setPreview(await previewConvert(no.trim(), token));
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setLooking(false);
    }
  };

  const look = (e) => {
    e.preventDefault();
    check(memberNo);
  };

  // Opened from a member's page ("Make this person staff"): check them at once.
  const tokenReady = !!token?.headers?.Authorization && !/undefined|null/.test(token.headers.Authorization);
  const fromMember = search.get("member_no");
  useEffect(() => {
    if (fromMember && tokenReady) check(fromMember);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromMember, tokenReady]);

  const convert = async () => {
    if (!role) return toast.error("Choose a role.");
    setSaving(true);
    try {
      const staff = await convertMember(
        { member_no: preview.member_no, staff_role: role, job_title: jobTitle || null, staff_access_expires_on: expires || null },
        token
      );
      toast.success(`${staff.first_name} is now staff. They sign in with ${staff.member_no} and their current password.`);
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      router.push(`${STAFF_BASE}/${staff.id}`);
    } catch (err) {
      toast.error(errorText(err));
      setSaving(false);
    }
  };

  return (
    <SubPage
      backHref={`${STAFF_BASE}`}
      backLabel="Staff & roles"
      title="Turn a member account into staff"
      description="For staff, such as a bookkeeper, who were added as members by mistake."
      icon={Repeat}
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <form onSubmit={look} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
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
              <p className="text-sm text-stone-500">{preview.member_no}{preview.email ? ` · ${preview.email}` : ""}{preview.is_sacco_admin ? " · SACCO admin" : ""}</p>

              {preview.can_convert ? (
                <>
                  <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-stone-700">
                    <li>They stop being a member and leave the members list.</li>
                    <li>
                      {preview.savings_accounts || preview.fee_accounts
                        ? `Their ${preview.savings_accounts} empty savings and ${preview.fee_accounts} unpaid fee accounts are removed. No money has moved through them.`
                        : "They have no savings or fee accounts."}
                    </li>
                    {preview.is_sacco_admin && <li>They lose SACCO admin rights and get only what the role allows.</li>}
                    <li>They keep their login ID and password, and are signed out once.</li>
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
                      <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputClass} />
                    </label>
                    <label className="block">
                      <span className={labelClass}>Access ends (optional)</span>
                      <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={inputClass} />
                    </label>
                  </div>
                  <div className="mt-4">
                    <Button onClick={convert} disabled={saving}>{saving ? "Converting..." : "Turn into staff"}</Button>
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                  <p className="font-medium">This account can&apos;t become staff</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {preview.blockers.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="self-start rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600 sm:p-5">
          <p className="font-medium text-stone-800">When to use this</p>
          <p className="mt-1">
            If a bookkeeper or auditor was added as a member so they could sign in, turn their account into staff here. Members with savings,
            loans, fee payments or guarantees can&apos;t be converted, because that would change the books. For them, keep the member account,
            take away admin rights, and add the person again as new staff with a different email.
          </p>
        </div>
      </div>
    </SubPage>
  );
}
