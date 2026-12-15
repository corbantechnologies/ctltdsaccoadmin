"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { LogOut } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchExitPreview } from "@/hooks/memberexits/actions";
import { createMemberExit } from "@/services/memberexits";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Loading, apiError, inputClass, today } from "@/components/accounting/ui";
import { EXIT_TYPES } from "@/components/memberexits/constants";
import SettlementView from "@/components/memberexits/SettlementView";

function NewExit() {
  const router = useRouter();
  const params = useSearchParams();
  const token = useAxiosAuth();
  const [memberNo, setMemberNo] = useState(params.get("member") || "");
  const [lookup, setLookup] = useState(params.get("member") || "");
  const [form, setForm] = useState({ exit_type: "Voluntary", notice_date: today(), reason: "" });
  const [busy, setBusy] = useState(false);
  const { data: preview, isLoading, error } = useFetchExitPreview(lookup);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const x = await createMemberExit({ member: lookup, ...form }, token);
      toast.success("Exit started. Fill in the settlement choices next.");
      router.push(`/sacco-admin/member-exits/${x.reference}`);
    } catch (err) {
      toast.error(apiError(err, "Could not start the exit."), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage
      backHref="/sacco-admin/member-exits"
      backLabel="Member exits"
      title="Start an exit"
      icon={LogOut}
      description="Look up the member to see what leaving would look like today. Nothing moves until another admin approves the exit."
    >
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLookup(memberNo.trim());
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <div className="w-56">
              <Field label="Member number">
                <input className={inputClass} value={memberNo} onChange={(e) => setMemberNo(e.target.value)} />
              </Field>
            </div>
            <Button type="submit" variant="outline">Look up</Button>
          </form>
        </CardContent>
      </Card>

      {lookup && isLoading && <Loading />}
      {lookup && error && <p className="text-sm text-red-600">{apiError(error, "Member not found.")}</p>}
      {preview && (
        <>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <p className="mb-3 text-sm">
                <span className="font-semibold">{preview.member_name}</span>{" "}
                <span className="text-stone-400">({preview.member_no})</span>, status {preview.membership_status}
              </p>
              <form onSubmit={start} className="grid gap-3 sm:grid-cols-3">
                <Field label="Type of exit">
                  <select className={inputClass} value={form.exit_type} onChange={set("exit_type")}>
                    {EXIT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label={form.exit_type === "Deceased" ? "Date of death / notified" : "Notice date"}>
                  <input className={inputClass} type="date" required value={form.notice_date} onChange={set("notice_date")} />
                </Field>
                <Field label="Reason (optional)">
                  <input className={inputClass} value={form.reason} onChange={set("reason")} />
                </Field>
                <div className="sm:col-span-3 flex justify-end">
                  <Button type="submit" disabled={busy}>{busy ? "Starting..." : "Start exit"}</Button>
                </div>
              </form>
              <p className="mt-2 text-xs text-stone-500">
                Starting marks the member as {form.exit_type === "Deceased" ? "Deceased" : "Exiting"}. They can still sign
                in until the exit is approved.
              </p>
            </CardContent>
          </Card>
          <SettlementView settlement={preview} />
        </>
      )}
    </SubPage>
  );
}

export default function NewExitPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewExit />
    </Suspense>
  );
}
