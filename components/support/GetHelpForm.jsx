"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, KeyRound, Loader2, Mail, MessageCircle, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { apiActions } from "@/tools/axios";
import { PORTAL, SACCO_CONFIG } from "@/lib/sacco-config";
import { errorText, inputClass } from "./parts";

// "Can't sign in? Get help": the one support page that needs no account.
// It opens a ticket on the SACCO's support desk (marked "Login page"), and
// shows the office's phone, WhatsApp and email for anyone in a hurry.

const PROBLEMS = [
  ["forgot_password", "I forgot my password"],
  ["no_activation_email", "I never got the activation or reset email"],
  ["wrong_email", "My email address is wrong, or I have no email"],
  ["account_locked", "My account is locked or says inactive"],
  ["error", "The page shows an error"],
  ["other", "Something else"],
];

// 0712 345 678 or +254 712 345 678 -> 254712345678, for wa.me links.
function whatsappNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
}

function ContactLinks() {
  const phone = SACCO_CONFIG.supportPhone;
  const whatsapp = whatsappNumber(SACCO_CONFIG.supportWhatsapp);
  const email = SACCO_CONFIG.supportEmail;
  if (!phone && !whatsapp && !email) return null;
  const item =
    "flex min-w-0 items-center gap-2 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-700 hover:bg-stone-50";
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Or contact the office</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {phone && (
          <a href={`tel:${phone.replace(/\s/g, "")}`} className={item}>
            <Phone className="h-4 w-4 shrink-0 text-stone-500" />
            <span className="truncate">Call {phone}</span>
          </a>
        )}
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello ${SACCO_CONFIG.name}, I can't sign in to the portal.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={item}
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">WhatsApp</span>
          </a>
        )}
        {email && (
          <a href={`mailto:${email}?subject=${encodeURIComponent("I can't sign in")}`} className={`${item} sm:col-span-2`}>
            <Mail className="h-4 w-4 shrink-0 text-stone-500" />
            <span className="truncate">{email}</span>
          </a>
        )}
      </div>
    </div>
  );
}

export default function GetHelpForm() {
  const staff = PORTAL !== "member";
  const [values, setValues] = useState({ name: "", member_no: "", phone: "", email: "", problem: "", details: "", website: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const response = await apiActions.post("/api/v1/support/public/help/", {
        ...values,
        problem: values.problem || "other",
        portal: PORTAL,
      });
      setDone(response?.data || {});
    } catch (err) {
      setError(
        err?.response?.status === 429 && !err?.response?.data?.detail?.includes("office")
          ? "You have sent several requests already. Please wait a while, or contact the office below."
          : errorText(err)
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="space-y-1 border-b border-stone-200 p-5 text-center sm:p-6">
        <div className="relative mx-auto mb-3 h-14 w-14">
          <Image src={SACCO_CONFIG.logoUrl} alt={`${SACCO_CONFIG.name} logo`} fill className="object-contain" />
        </div>
        <h1 className="text-xl font-semibold text-stone-900">Can&apos;t sign in?</h1>
        <p className="text-sm text-stone-600">
          Tell {SACCO_CONFIG.name} who you are and what is wrong. The office will call or email you to get you back in.
        </p>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {done ? (
          <div className="space-y-3 rounded-md bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              {done.number ? `Request ${done.number} sent` : "Request sent"}
            </div>
            <p>{done.detail || "Thank you. The SACCO office has your request and will contact you."}</p>
            {done.number && <p className="text-emerald-800">Keep the number {done.number} in case you call the office.</p>}
          </div>
        ) : (
          <>
            <Link
              href="/forgot-password"
              className="flex items-start gap-3 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm hover:bg-stone-100"
            >
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
              <span>
                <span className="font-medium text-stone-900">Forgot your password?</span>
                <span className="block text-stone-600">If your email is on your account, you can reset it yourself.</span>
              </span>
            </Link>

            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">Full name</span>
                  <input required autoComplete="name" value={values.name} onChange={set("name")} className={inputClass} placeholder="As registered with the SACCO" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-stone-700">
                    {staff ? "Member or staff number" : "Member number"} <span className="font-normal text-stone-400">(if you know it)</span>
                  </span>
                  <input value={values.member_no} onChange={set("member_no")} className={inputClass} placeholder="e.g. SPR-0012" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-stone-700">Phone number</span>
                  <input required type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} className={inputClass} placeholder="0712 345 678" />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">
                    Email <span className="font-normal text-stone-400">(optional, for the reply)</span>
                  </span>
                  <input type="email" autoComplete="email" value={values.email} onChange={set("email")} className={inputClass} placeholder="you@example.com" />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">What is wrong?</span>
                  <select required value={values.problem} onChange={set("problem")} className={inputClass}>
                    <option value="" disabled>Pick one</option>
                    {PROBLEMS.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium text-stone-700">
                    Anything else? <span className="font-normal text-stone-400">(optional)</span>
                  </span>
                  <textarea rows={3} maxLength={2000} value={values.details} onChange={set("details")} className={inputClass} placeholder="e.g. the error message you see" />
                </label>
                {/* Hidden from people; bots fill it in and are quietly ignored. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label>
                    Website
                    <input tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
                  </label>
                </div>
              </div>
              {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button type="submit" className="w-full" disabled={sending}>
                {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {sending ? "Sending..." : "Send to the SACCO office"}
              </Button>
            </form>
          </>
        )}

        <ContactLinks />

        <p className="text-center text-sm">
          <Link href="/login" className="font-medium text-[var(--primary)] hover:underline">&larr; Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
