"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, ShieldCheck, UserCog, UserPlus, Repeat, LifeBuoy, UserCheck, Ban, Eye, Pencil } from "lucide-react";

import PageActions from "@/components/general/PageActions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFetchRoles, useFetchStaff, useFetchStaffActivity } from "@/hooks/staff/actions";
import { AREAS, NEVER_FOR_STAFF, PERMISSION_GUIDE, STAFF_BASE, StaffStatusBadge, userTypeLabel, formatDate, formatDateTime, inputClass, permissionSummary } from "./parts";

const TABLE =
  "w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200";
const THEAD = "border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500";
const TH = "whitespace-nowrap px-4 py-2.5 font-medium";

function Card({ children }) {
  return <div className="rounded-lg border border-stone-200 bg-white shadow-sm">{children}</div>;
}

function Empty({ icon: Icon, title, body, action }) {
  return (
    <div className="px-6 py-12 text-center">
      <Icon className="mx-auto h-8 w-8 text-stone-300" />
      <p className="mt-3 font-medium text-stone-800">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function Loading() {
  return <p className="px-4 py-10 text-sm text-stone-500">Loading...</p>;
}

function Failed() {
  return <p className="m-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not load this. Refresh to try again.</p>;
}

function StaffTab() {
  const router = useRouter();
  const { data: staff = [], isLoading, isError } = useFetchStaff();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const rows = term
    ? staff.filter((s) => [s.first_name, s.last_name, s.member_no, s.email, s.staff_role_name, s.job_title].join(" ").toLowerCase().includes(term))
    : staff;

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-stone-200 p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone-600">{staff.length} staff {staff.length === 1 ? "user" : "users"}</p>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, login ID, email or role" className={`${inputClass} pl-9`} />
        </div>
      </div>
      {isLoading ? <Loading /> : isError ? <Failed /> : rows.length === 0 ? (
        <Empty icon={UserCog} title={staff.length ? "No one matches" : "No staff yet"}
          body={staff.length ? "Try another search." : "Give a member staff access, or add staff who aren't members, such as an external auditor. They sign in to the admin portal and see only what their role allows."}
          action={!staff.length && (
            <Link href={`${STAFF_BASE}/new`} className="inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800">
              <Plus className="h-4 w-4" /> Add staff
            </Link>
          )} />
      ) : (
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr>
                <th className={TH}>Name</th>
                <th className={TH}>Login ID</th>
                <th className={TH}>Account</th>
                <th className={TH}>Role</th>
                <th className={TH}>Status</th>
                <th className={TH}>Access until</th>
                <th className={TH}>Last sign-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((s) => (
                <tr key={s.id} className="cursor-pointer hover:bg-stone-50" onClick={() => router.push(`${STAFF_BASE}/${s.id}`)}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link href={`${STAFF_BASE}/${s.id}`} className="font-medium text-stone-900 hover:underline">{s.first_name} {s.last_name}</Link>
                    <span className="block text-xs text-stone-500">{[s.job_title, s.email].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-stone-700">{s.member_no}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${s.user_type === "hybrid" ? "bg-sky-50 text-sky-700" : "bg-stone-100 text-stone-700"}`}>{userTypeLabel(s.user_type)}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-stone-700">{s.staff_role_name || "–"}</td>
                  <td className="whitespace-nowrap px-4 py-3"><StaffStatusBadge status={s.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-stone-600">{s.staff_access_expires_on ? formatDate(s.staff_access_expires_on) : <span className="text-stone-400">No end date</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-stone-600">{s.last_login ? formatDateTime(s.last_login) : <span className="text-stone-400">Never</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function RolesTab() {
  const router = useRouter();
  const { data: roles = [], isLoading, isError } = useFetchRoles();
  return (
    <Card>
      {isLoading ? <Loading /> : isError ? <Failed /> : roles.length === 0 ? (
        <Empty icon={ShieldCheck} title="No roles yet" body="A role is a set of things staff can see or change, such as Bookkeeper or Auditor." />
      ) : (
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr>
                <th className={TH}>Role</th>
                <th className={TH}>Can do</th>
                <th className={TH}>Staff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {roles.map((r) => (
                <tr key={r.id} className="cursor-pointer hover:bg-stone-50" onClick={() => router.push(`${STAFF_BASE}/roles/${r.id}`)}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link href={`${STAFF_BASE}/roles/${r.id}`} className="font-medium text-stone-900 hover:underline">{r.name}</Link>
                    {r.description && <span className="block text-xs text-stone-500">{r.description}</span>}
                  </td>
                  <td className="min-w-[18rem] px-4 py-3 text-stone-600">
                    <div className="flex flex-wrap gap-1">
                      {permissionSummary(r.permissions).map((p) => (
                        <span key={p} className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-700">{p}</span>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-stone-700">{r.staff_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function ActivityTab() {
  const { data: staff = [] } = useFetchStaff();
  const [user, setUser] = useState("");
  const [q, setQ] = useState("");
  const params = { ...(user ? { user } : {}), ...(q.trim() ? { search: q.trim() } : {}) };
  const { data, isLoading, isError } = useFetchStaffActivity(params);
  const logs = data?.results || [];

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-stone-200 p-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm text-stone-600">Everything staff users open or change, newest first.</p>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
          <select value={user} onChange={(e) => setUser(e.target.value)} className={`${inputClass} sm:w-56`}>
            <option value="">All staff</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search activity" className={`${inputClass} pl-9`} />
          </div>
        </div>
      </div>
      {isLoading ? <Loading /> : isError ? <Failed /> : logs.length === 0 ? (
        <Empty icon={ShieldCheck} title="No activity yet" body="When staff sign in and work, each page they open and each change they make shows here." />
      ) : (
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr>
                <th className={TH}>When</th>
                <th className={TH}>Who</th>
                <th className={TH}>Area</th>
                <th className={TH}>What</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{formatDateTime(l.created_at)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-stone-900">{l.user_name}<span className="block text-xs text-stone-500">{l.user_member_no}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{l.module}</td>
                  <td className="min-w-[22rem] px-4 py-2.5 text-stone-700">
                    <span className={`mr-2 rounded px-1.5 py-0.5 font-mono text-[11px] ${l.action === "VIEW" ? "bg-stone-100 text-stone-600" : /_(4|5)\d\d$/.test(l.action) ? "bg-red-50 text-red-700" : "bg-sky-50 text-sky-700"}`}>
                      {l.action === "VIEW" ? "opened" : l.action}
                    </span>
                    {l.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function PermissionsTab() {
  return (
    <div className="space-y-4">
      <Card>
        <div className="border-b border-stone-200 px-4 py-3">
          <p className="text-sm font-medium text-stone-900">What each permission allows</p>
          <p className="mt-0.5 text-xs text-stone-500">
            A role gives each area one of three levels: no access, view, or view and change. &quot;View and change&quot; includes everything under view.
            SACCO admins can do all of this.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr>
                <th className={TH}>Area</th>
                <th className={TH}><span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> View lets them see</span></th>
                <th className={TH}><span className="inline-flex items-center gap-1"><Pencil className="h-3.5 w-3.5" /> View and change also lets them</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 align-top">
              {AREAS.map((a) => {
                const g = PERMISSION_GUIDE[a.key] || { view: [a.view], manage: a.manage ? [a.manage] : [] };
                return (
                  <tr key={a.key}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-stone-900">{a.label}</td>
                    <td className="min-w-[16rem] px-4 py-3 text-stone-700">
                      <ul className="list-disc space-y-0.5 pl-4">{g.view.map((x) => <li key={x}>{x}</li>)}</ul>
                    </td>
                    <td className="min-w-[16rem] px-4 py-3 text-stone-700">
                      {g.manage.length ? (
                        <ul className="list-disc space-y-0.5 pl-4">{g.manage.map((x) => <li key={x}>{x}</li>)}</ul>
                      ) : (
                        <span className="text-stone-400">View only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="px-4 py-3">
            <p className="flex items-center gap-1.5 text-sm font-medium text-stone-900"><Ban className="h-4 w-4 text-red-500" /> Staff can never</p>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-stone-700">{NEVER_FOR_STAFF.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </Card>
        <Card>
          <div className="px-4 py-3 text-sm text-stone-700">
            <p className="font-medium text-stone-900">Kinds of account</p>
            <ul className="mt-2 space-y-1.5">
              <li><span className="font-medium">Member:</span> member portal only.</li>
              <li><span className="font-medium">Member and staff:</span> a member who also works for the SACCO. Like SACCO admins, they use the admin portal only: their own savings and loans under &quot;Me&quot;, and staff work as their role allows.</li>
              <li><span className="font-medium">Staff only:</span> not a member, such as an external auditor or a Corban onboarding helper. Admin portal only.</li>
              <li><span className="font-medium">SACCO admin:</span> sees and changes everything in the admin portal.</li>
            </ul>
            <p className="mt-2 text-xs text-stone-500">Everything staff open or change is recorded on the Activity tab.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

const TABS = ["staff", "roles", "permissions", "activity"];

export default function StaffPage() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = TABS.includes(search.get("tab")) ? search.get("tab") : "staff";
  const setTab = (t) => router.replace(t === "staff" ? pathname : `${pathname}?tab=${t}`, { scroll: false });

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-stone-900">Staff & roles</h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-600">
            People who work for the SACCO, such as bookkeepers and auditors. They can be members too, or staff only. In this portal they see only what their role allows.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PageActions
            items={[
              { label: "Give a member staff access", description: "They stay a member, and get a role in the admin portal.", icon: UserCheck, href: `${STAFF_BASE}/grant` },
              { label: "Add staff (not a member)", description: "Invite someone by email, such as an external auditor.", icon: UserPlus, href: `${STAFF_BASE}/new` },
              { label: "Give onboarding access", description: "For Corban Technologies staff helping set up the SACCO, with an end date.", icon: LifeBuoy, href: `${STAFF_BASE}/new?onboarding=1` },
              null,
              { label: "Turn a member account into staff only", description: "For staff added as members by mistake. They stop being a member.", icon: Repeat, href: `${STAFF_BASE}/convert` },
              null,
              { label: "New role", description: "Choose what a role can see and change.", icon: ShieldCheck, href: `${STAFF_BASE}/roles/new` },
            ]}
          />
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-fit">
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="staff"><StaffTab /></TabsContent>
        <TabsContent value="roles"><RolesTab /></TabsContent>
        <TabsContent value="permissions"><PermissionsTab /></TabsContent>
        <TabsContent value="activity">{tab === "activity" && <ActivityTab />}</TabsContent>
      </Tabs>
    </div>
  );
}
