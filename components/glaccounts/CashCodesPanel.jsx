"use client";

import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFetchCashBook } from "@/hooks/financials/actions";

// Only these GL codes count as cash and bank (Cash Book, cash checks in setup
// mode). The list comes from the API's cash book. Shown on GL Accounts Setup so
// cash and bank accounts get one of these codes when the chart is built.
export function useCashCodes() {
    const { data } = useFetchCashBook();
    return data?.cash_codes || (data?.note?.match(/\d{4,}/g) || []).map((code) => ({ code }));
}

export default function CashCodesPanel({ glaccounts = [], onAdd, onEdit }) {
    const codes = useCashCodes();
    if (!codes.length) return null;

    const byCode = Object.fromEntries(glaccounts.map((a) => [String(a.code), a]));
    const rows = codes.map((c) => ({ ...c, account: byCode[c.code] }));
    const active = rows.filter((r) => r.account?.is_active).length;

    return (
        <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 px-4 py-3">
                <div>
                    <h2 className="text-sm font-semibold text-stone-900">Cash and bank GL codes</h2>
                    <p className="text-xs text-stone-500">
                        Only these codes count as cash in the Cash Book and the setup checks. Give every cash and bank account one of them.
                    </p>
                </div>
                <span className="text-xs text-stone-600">{active} of {rows.length} set up</span>
            </div>
            <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {rows.map(({ code, account }) => {
                    const ok = account?.is_active;
                    return (
                        <div
                            key={code}
                            className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 ${ok ? "border-stone-200 bg-white" : "border-dashed border-amber-300 bg-amber-50"}`}
                        >
                            <div className="min-w-0">
                                <p className="font-mono text-base font-semibold tracking-wide text-stone-900">{code}</p>
                                <p className={`truncate text-xs ${ok ? "text-stone-600" : "text-amber-700"}`}>
                                    {ok ? account.name : account ? `${account.name} (inactive)` : "Not set up yet"}
                                </p>
                            </div>
                            {!ok && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 shrink-0 px-2 text-xs"
                                    onClick={() => (account ? onEdit?.(account) : onAdd?.(code))}
                                >
                                    {account ? <><Pencil className="size-3.5" /> Activate</> : <><Plus className="size-3.5" /> Add</>}
                                </Button>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
