"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ShieldCheck, Trash2 } from "lucide-react";

import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchRole } from "@/hooks/staff/actions";
import { createRole, deleteRole, updateRole } from "@/services/staff";
import { STAFF_BASE, AREAS, PERMISSION_GUIDE, errorText, inputClass, labelClass } from "./parts";

const levelsFrom = (permissions = []) =>
  Object.fromEntries(
    AREAS.map((a) => [a.key, permissions.includes(`${a.key}.manage`) ? "manage" : permissions.includes(`${a.key}.view`) ? "view" : "none"])
  );

/** Create a role (no id) or change one (id): a name and what it can see or change. */
export default function RoleForm({ id }) {
  const router = useRouter();
  const token = useAxiosAuth();
  const queryClient = useQueryClient();
  const editing = !!id;
  const { data: role, isLoading } = useFetchRole(id);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [levels, setLevels] = useState(levelsFrom([]));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (role) {
      setName(role.name);
      setDescription(role.description || "");
      setLevels(levelsFrom(role.permissions));
    }
  }, [role]);

  const permissions = AREAS.flatMap((a) => (levels[a.key] === "none" ? [] : [`${a.key}.${levels[a.key]}`]));

  const done = () => {
    queryClient.invalidateQueries({ queryKey: ["staff-roles"] });
    router.push(`${STAFF_BASE}?tab=roles`);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!permissions.length) return toast.error("Give the role access to at least one area.");
    setSaving(true);
    try {
      const values = { name, description, permissions };
      if (editing) await updateRole(id, values, token);
      else await createRole(values, token);
      toast.success(editing ? "Role saved. Staff with it get the change within a few minutes." : "Role added.");
      done();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await deleteRole(id, token);
      toast.success("Role deleted.");
      done();
    } catch (err) {
      toast.error(errorText(err));
      setSaving(false);
    }
  };

  if (editing && isLoading) return <p className="text-sm text-stone-500">Loading...</p>;
  if (editing && !role) return <p className="text-sm text-stone-500">This role wasn&apos;t found.</p>;

  return (
    <SubPage
      backHref={`${STAFF_BASE}?tab=roles`}
      backLabel="Staff & roles"
      title={editing ? role.name : "New role"}
      description={editing ? `${role.staff_count} staff ${role.staff_count === 1 ? "user has" : "users have"} this role.` : "Choose what staff with this role can see and change."}
      icon={ShieldCheck}
    >
      <form onSubmit={save} className="space-y-4">
        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <label className="block">
              <span className={labelClass}>Name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Bookkeeper" className={inputClass} />
            </label>
            <label className="block">
              <span className={labelClass}>Description (optional)</span>
              <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this role is for" className={inputClass} />
            </label>
          </div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-200 px-4 py-3">
            <p className="text-sm font-medium text-stone-900">What this role can do</p>
            <p className="mt-0.5 text-xs text-stone-500">
              Staff can never change SACCO settings, manage staff, or make anyone an admin. Those stay with SACCO admins.{" "}
              <a href={`${STAFF_BASE}?tab=permissions`} target="_blank" rel="noreferrer" className="underline">See the full list of permissions</a>.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Area</th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-center font-medium">No access</th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-center font-medium">View</th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-center font-medium">View and change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {AREAS.map((a) => (
                  <tr key={a.key}>
                    <td className="min-w-[16rem] px-4 py-3">
                      <span className="font-medium text-stone-900">{a.label}</span>
                      <span className="mt-0.5 block text-xs text-stone-500">
                        <span className="font-medium text-stone-600">View:</span> {(PERMISSION_GUIDE[a.key]?.view || [a.view]).join(", ")}.
                      </span>
                      {a.manage && (
                        <span className="block text-xs text-stone-500">
                          <span className="font-medium text-stone-600">Change:</span> {(PERMISSION_GUIDE[a.key]?.manage || [a.manage]).join(", ")}.
                        </span>
                      )}
                    </td>
                    {["none", "view", "manage"].map((level) => (
                      <td key={level} className="px-4 py-3 text-center">
                        {level === "manage" && !a.manage ? (
                          <span className="text-xs text-stone-300">–</span>
                        ) : (
                          <input
                            type="radio"
                            name={`level-${a.key}`}
                            aria-label={`${a.label}: ${level === "none" ? "no access" : level === "view" ? "view" : "view and change"}`}
                            checked={levels[a.key] === level}
                            onChange={() => setLevels((l) => ({ ...l, [a.key]: level }))}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save role" : "Add role"}</Button>
          <Button type="button" variant="outline" className="bg-white" onClick={() => router.push(`${STAFF_BASE}?tab=roles`)}>Cancel</Button>
          {editing && (
            <Button type="button" variant="outline" className="ml-auto bg-white text-red-600 hover:bg-red-50" onClick={remove} disabled={saving || role.staff_count > 0}
              title={role.staff_count > 0 ? "Give its staff another role first" : undefined}>
              <Trash2 className="h-4 w-4" /> Delete role
            </Button>
          )}
        </div>
      </form>
    </SubPage>
  );
}
