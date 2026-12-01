"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useSupportOptions } from "@/hooks/support/actions";
import { createTicket } from "@/services/support";
import { PORTAL, SACCO_CONFIG } from "@/lib/sacco-config";
import { IS_STAFF_PORTAL, SUPPORT_BASE, errorText, inputClass } from "./parts";

export default function NewTicketForm() {
  const token = useAxiosAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const from = useSearchParams()?.get("from") || "";
  const { data: options } = useSupportOptions();
  const [values, setValues] = useState({ category: IS_STAFF_PORTAL ? "technical" : "", subject: "", body: "", priority: "normal" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const ticket = await createTicket({ ...values, category: values.category || "other", portal: PORTAL, page: from }, token);
      queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
      queryClient.invalidateQueries({ queryKey: ["support-summary"] });
      toast.success(`Sent. Your ticket number is ${ticket.number}.`);
      router.push(`${SUPPORT_BASE}/${ticket.number}`);
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <Link href={SUPPORT_BASE} className="text-sm text-stone-500 hover:underline">&larr; Support</Link>
      <div className="mb-6 mt-1">
        <h1 className="text-xl font-semibold text-stone-900">{IS_STAFF_PORTAL ? "Raise a ticket" : "Log an issue"}</h1>
        <p className="mt-1 max-w-2xl text-sm text-stone-600">
          {IS_STAFF_PORTAL
            ? "For problems with the system. It goes to the Wananchi Mali support team with your SACCO's name, and to your SACCO's support inbox."
            : `Tell ${SACCO_CONFIG.name} what is wrong. You'll get a ticket number, and you can follow the replies here and by email.`}
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-stone-700">What is it about?</span>
            <select required value={values.category} onChange={set("category")} className={inputClass}>
              <option value="" disabled>Pick a topic</option>
              {(options?.categories || []).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          {IS_STAFF_PORTAL && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-stone-700">How urgent?</span>
              <select value={values.priority} onChange={set("priority")} className={inputClass}>
                {(options?.priorities || []).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
          )}
        </div>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-stone-700">Subject</span>
          <input required maxLength={200} value={values.subject} onChange={set("subject")} className={inputClass}
            placeholder="For example: My March deposit is not showing" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-stone-700">Describe the issue</span>
          <textarea required rows={6} maxLength={5000} value={values.body} onChange={set("body")} className={inputClass}
            placeholder="What happened, when, and any amounts or reference numbers that help." />
          <span className="block text-xs text-stone-500">Never share your password or PIN.</span>
        </label>
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
          <Button type="button" variant="outline" onClick={() => router.push(SUPPORT_BASE)}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}Send</Button>
        </div>
      </form>
    </div>
  );
}
