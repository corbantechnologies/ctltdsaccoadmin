"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Mail, UserCog, UserPlus } from "lucide-react";

import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchRoles, useFetchStaffUser } from "@/hooks/staff/actions";
import { createStaff, resendStaffInvite, updateStaff } from "@/services/staff";
import { StaffStatusBadge, errorText, formatDateTime, inputClass, labelClass, permissionSummary } from "./parts";

const EMPTY = { first_name: "", last_name: "", email: "", phone: "", job_title: "", member_no: "", staff_role: "", staff_access_expires_on: "" };

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

/** Add a staff user (no id) or change one (id). */
export default function StaffForm({ id }) {
  const router = useRouter();
  const token = useAxiosAuth();
  const queryClient = useQueryClient();
  const editing = !!id;
  const { data: roles = [], isLoading: rolesLoading } = useFetchRoles();
  const { data: existing, isLoading } = useFetchStaffUser(id);
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setValues({
        ...EMPTY,
        ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, existing[k] ?? ""])),
      });
    }
  }, [existing]);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const role = roles.find((r) => r.id === values.staff_role);

  const payload = () => ({
    ...values,
    phone: values.phone || null,
    job_title: values.job_title || null,
    staff_access_expires_on: values.staff_access_expires_on || null,
    ...(editing ? {} : { member_no: values.member_no || "" }),
  });

  const save = async (e) => {
    e.preventDefault();
    if (!values.staff_role) return toast.error("Choose a role.");
    setSaving(true);
    try {
      if (editing) {
        await updateStaff(id, payload(), token);
        toast.success("Saved.");
      } else {
        const created = await createStaff(payload(), token);
        toast.success(created.invite_sent ? `Added. Invite sent to ${created.email}.` : "Added, but the invite email could not be sent. Send it again from their page.");
      }
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      queryClient.invalidateQueries({ queryKey: ["staff-roles"] });
      router.push("/sacco-admin/staff");
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    setSaving(true);
    try {
      await updateStaff(id, { is_active: !existing.is_active }, token);
      toast.success(existing.is_active ? "Switched off. They have been signed out." : "Switched back on.");
      queryClient.invalidateQueries({ queryKey: ["staff"] });
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const resend = async () => {
    try {
      const r = await resendStaffInvite(id, token);
      toast.success(r.detail || "Invite sent.");
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  if (editing && isLoading) return <p className="text-sm text-stone-500">Loading...</p>;
  if (editing && !existing) return <p className="text-sm text-stone-500">This staff user wasn&apos;t found.</p>;

  return (
    <SubPage
      backHref="/sacco-admin/staff"
      backLabel="Staff & roles"
      title={editing ? `${existing.first_name} ${existing.last_name}` : "Add staff"}
      description={editing ? `Login ID ${existing.member_no}` : "They get an email to set a password, then sign in to this portal with their login ID."}
      icon={editing ? UserCog : UserPlus}
    >
      <form onSubmit={save} className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="mb-4 text-sm font-medium text-stone-900">Details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name"><input required value={values.first_name} onChange={set("first_name")} className={inputClass} /></Field>
              <Field label="Last name"><input required value={values.last_name} onChange={set("last_name")} className={inputClass} /></Field>
              <Field label="Email" hint="The invite and password resets go here."><input required type="email" value={values.email} onChange={set("email")} className={inputClass} /></Field>
              <Field label="Phone (optional)"><input value={values.phone} onChange={set("phone")} className={inputClass} /></Field>
              <Field label="Job title (optional)" hint="For example: External auditor, Bookkeeper."><input value={values.job_title} onChange={set("job_title")} className={inputClass} /></Field>
              <Field label="Login ID" hint={editing ? "What they type to sign in." : "Leave empty to make one, such as STF26123."}>
                <input value={values.member_no} onChange={set("member_no")} placeholder={editing ? "" : "Made for you"} className={`${inputClass} font-mono`} required={editing} />
              </Field>
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="mb-4 text-sm font-medium text-stone-900">Access</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role" hint={<Link href="/sacco-admin/staff?tab=roles" className="hover:underline">Manage roles</Link>}>
                <select required value={values.staff_role} onChange={set("staff_role")} className={inputClass} disabled={rolesLoading}>
                  <option value="">Choose a role</option>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </Field>
              <Field label="Access ends (optional)" hint="Good for auditors. After this day they can't sign in.">
                <input type="date" value={values.staff_access_expires_on || ""} onChange={set("staff_access_expires_on")} className={inputClass} />
              </Field>
            </div>
            {role && (
              <div className="mt-4 rounded-md bg-stone-50 px-3 py-2.5 text-sm text-stone-700">
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-stone-500">{role.name} can</p>
                <div className="flex flex-wrap gap-1">
                  {permissionSummary(role.permissions).map((p) => <span key={p} className="rounded-full bg-white px-2 py-0.5 text-xs ring-1 ring-stone-200">{p}</span>)}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Add and send invite"}</Button>
            <Button type="button" variant="outline" className="bg-white" onClick={() => router.push("/sacco-admin/staff")}>Cancel</Button>
          </div>
        </div>

        {editing && (
          <div className="space-y-4">
            <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <p className="mb-3 text-sm font-medium text-stone-900">Status</p>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-stone-500">Status</dt><dd><StaffStatusBadge status={existing.status} /></dd></div>
                <div className="flex justify-between gap-3"><dt className="text-stone-500">Last sign-in</dt><dd className="text-stone-900">{existing.last_login ? formatDateTime(existing.last_login) : "Never"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-stone-500">Added</dt><dd className="text-stone-900">{formatDateTime(existing.created_at)}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {existing.status === "invited" && (
                  <Button type="button" variant="outline" className="bg-white" onClick={resend}><Mail className="h-4 w-4" /> Send invite again</Button>
                )}
                <Button type="button" variant="outline" className={existing.is_active ? "bg-white text-red-600 hover:bg-red-50" : "bg-white"} onClick={toggleActive} disabled={saving}>
                  {existing.is_active ? "Switch off access" : "Switch access back on"}
                </Button>
              </div>
              <p className="mt-3 text-xs text-stone-500">Switching off signs them out at once. Their history stays in the activity log.</p>
            </div>
            <Link href={`/sacco-admin/staff?tab=activity`} className="block text-sm text-stone-600 hover:underline">See staff activity</Link>
          </div>
        )}
      </form>
    </SubPage>
  );
}
