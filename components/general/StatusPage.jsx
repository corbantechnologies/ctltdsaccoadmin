"use client";

import Link from "next/link";
import { useState } from "react";
import { SACCO_CONFIG } from "@/lib/sacco-config";

// One branded page for "not found" and "something went wrong", so people
// never land on a bare framework or hosting error page.
export default function StatusPage({ code, title, message, actions }) {
  const [logoOk, setLogoOk] = useState(Boolean(SACCO_CONFIG.logoUrl));
  const support = SACCO_CONFIG.supportEmail;
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-6">
      <div className="w-full max-w-md rounded-lg border border-stone-200 bg-white p-8 text-center shadow-sm">
        {logoOk && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={SACCO_CONFIG.logoUrl}
            alt={`${SACCO_CONFIG.name} logo`}
            className="mx-auto mb-4 h-14 w-auto object-contain"
            onError={() => setLogoOk(false)}
          />
        )}
        {code && <p className="text-sm font-semibold tracking-wide text-[var(--primary,#1c1917)]">{code}</p>}
        <h1 className="mt-1 text-xl font-semibold text-stone-900">{title}</h1>
        <p className="mt-2 text-sm text-stone-600">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>
        <p className="mt-6 text-xs text-stone-500">
          Still stuck?{" "}
          <Link href="/get-help" className="font-medium underline underline-offset-2">
            Get help
          </Link>
          {support ? (
            <>
              {" "}or email{" "}
              <a href={`mailto:${support}`} className="font-medium underline underline-offset-2">
                {support}
              </a>
            </>
          ) : null}
          .
        </p>
        <p className="mt-2 text-xs text-stone-400">{SACCO_CONFIG.name}</p>
      </div>
    </main>
  );
}

export const primaryBtn = "rounded-md bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800";
export const outlineBtn = "rounded-md border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50";
