import React, { useRef, useState } from "react";
import { useFetchCashBook } from "@/hooks/financials/actions";
import MemberLoadingSpinner from "@/components/general/MemberLoadingSpinner";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ExportExcelButton from "@/components/reports/ExportExcelButton";

export default function CashBook() {
    const [asOfDate, setAsOfDate] = useState("");
    const reportRef = useRef(null);
    const [appliedDate, setAppliedDate] = useState("");
    const { data, isLoading, error } = useFetchCashBook(appliedDate);

    const handleApply = () => {
        setAppliedDate(asOfDate);
    };

    if (isLoading) return <MemberLoadingSpinner />;
    if (error || !data) return <div className="p-12 text-center text-muted-foreground">Unable to load Cash Book</div>;

    const { accounts, total_cash, as_of, note } = data;
    // Older APIs only send the note; pull the codes out of it.
    const cashCodes = data.cash_codes
        || (note?.match(/\d{4,}/g) || []).map((code) => ({ code, name: null, set_up: accounts.some((a) => a.code === code) }));
    const missing = cashCodes.filter((c) => !c.set_up).length;

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle>Cash Book</CardTitle>
                    <CardDescription>As of {new Date(as_of).toLocaleDateString()}</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Label htmlFor="asOfDate" className="whitespace-nowrap text-sm text-muted-foreground">As Of Date:</Label>
                    <Input
                        type="date"
                        id="asOfDate"
                        value={asOfDate}
                        onChange={(e) => setAsOfDate(e.target.value)}
                        className="w-auto"
                    />
                    <Button onClick={handleApply} size="sm">Apply</Button>
                    <ExportExcelButton targetRef={reportRef} title="Cash Book" subtitle={`As of ${new Date(as_of).toLocaleDateString()}`} fileName={`cash-book-${as_of}`} />
                </div>
            </CardHeader>
            <CardContent ref={reportRef}>
                {cashCodes.length > 0 && (
                    <div data-export-skip className="mb-5 rounded-lg border border-stone-200 bg-stone-50 p-4">
                        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-semibold text-stone-900">Cash and bank GL codes</h3>
                                <p className="text-xs text-stone-500">
                                    Only these codes count as cash. Use them for cash and bank accounts when onboarding.
                                </p>
                            </div>
                            <span className="text-xs text-stone-600">
                                {cashCodes.length - missing} of {cashCodes.length} set up
                            </span>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                            {cashCodes.map((c) => (
                                <div
                                    key={c.code}
                                    className={`rounded-md border px-3 py-2 ${c.set_up ? "border-stone-200 bg-white" : "border-dashed border-amber-300 bg-amber-50"}`}
                                >
                                    <p className="font-mono text-base font-semibold tracking-wide text-stone-900 sm:text-lg">{c.code}</p>
                                    <p className={`truncate text-xs ${c.set_up ? "text-stone-600" : "text-amber-700"}`}>
                                        {c.set_up ? (c.name || "Set up") : "Not set up yet"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="text-right mb-4">
                    <p className="text-sm text-muted-foreground">Total Cash & Bank</p>
                    <p className="text-base font-semibold text-primary break-words">{formatCurrency(total_cash)}</p>
                </div>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Account</TableHead>
                            <TableHead>Code</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {accounts.map((acc) => (
                            <TableRow key={acc.id}>
                                <TableCell>{acc.name}</TableCell>
                                <TableCell className="font-mono font-semibold text-stone-900">{acc.code}</TableCell>
                                <TableCell>{acc.category}</TableCell>
                                <TableCell className="text-right font-medium">{formatCurrency(Math.abs(acc.balance))}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {accounts.length === 0 && (
                    <p className="mt-4 text-sm text-stone-500">No GL account uses a cash code yet. Create one under Accounting with one of the codes above.</p>
                )}
            </CardContent>
        </Card>
    );
}