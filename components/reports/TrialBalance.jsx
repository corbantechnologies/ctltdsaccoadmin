import React, { useRef, useState } from "react";
import { useFetchTrialBalance } from "@/hooks/financials/actions";
import MemberLoadingSpinner from "@/components/general/MemberLoadingSpinner";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ExportExcelButton from "@/components/reports/ExportExcelButton";

export default function TrialBalance() {
    const [asOfDate, setAsOfDate] = useState("");
    const reportRef = useRef(null);
    const [appliedDate, setAppliedDate] = useState("");
    const [showMovements, setShowMovements] = useState(false);
    const { data, isLoading, error } = useFetchTrialBalance(appliedDate);

    const handleApply = () => {
        setAppliedDate(asOfDate);
    };

    if (isLoading) return <MemberLoadingSpinner />;
    if (error || !data) return <div className="p-12 text-center text-muted-foreground">Unable to load Trial Balance</div>;

    const { as_of } = data;
    // A trial balance shows each account's net balance in one column. Total
    // debits and credits (movements) are optional: a reversal adds to both,
    // which reads like double counting if shown on its own.
    const accounts = data.accounts.map((acc) => {
        const net = Number(acc.total_debit || 0) - Number(acc.total_credit || 0);
        return { ...acc, net_debit: net > 0 ? net : 0, net_credit: net < 0 ? -net : 0 };
    });
    const netDr = accounts.reduce((t, a) => t + a.net_debit, 0);
    const netCr = accounts.reduce((t, a) => t + a.net_credit, 0);
    const totals = data.totals;

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle>Trial Balance</CardTitle>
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
                    <label className="flex items-center gap-1.5 text-sm text-muted-foreground whitespace-nowrap">
                        <input type="checkbox" checked={showMovements} onChange={(e) => setShowMovements(e.target.checked)} />
                        Show total movements
                    </label>
                    <ExportExcelButton targetRef={reportRef} title="Trial Balance" subtitle={`As of ${new Date(as_of).toLocaleDateString()}`} fileName={`trial-balance-${as_of}`} />
                </div>
            </CardHeader>
            <CardContent ref={reportRef}>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Account</TableHead>
                            <TableHead>Code</TableHead>
                            {showMovements && <TableHead className="text-right">Total Debits</TableHead>}
                            {showMovements && <TableHead className="text-right">Total Credits</TableHead>}
                            <TableHead className="text-right">Debit</TableHead>
                            <TableHead className="text-right">Credit</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {accounts.map((acc) => (
                            <TableRow key={acc.code}>
                                <TableCell>{acc.name}</TableCell>
                                <TableCell className="font-mono">{acc.code}</TableCell>
                                {showMovements && <TableCell className="text-right text-stone-500">{formatCurrency(acc.total_debit)}</TableCell>}
                                {showMovements && <TableCell className="text-right text-stone-500">{formatCurrency(acc.total_credit)}</TableCell>}
                                <TableCell className="text-right font-medium">
                                    {acc.net_debit ? formatCurrency(acc.net_debit) : ""}
                                </TableCell>
                                <TableCell className="text-right font-medium">
                                    {acc.net_credit ? formatCurrency(acc.net_credit) : ""}
                                </TableCell>
                            </TableRow>
                        ))}
                        <TableRow className="font-semibold bg-muted/70">
                            <TableCell colSpan={2}>Grand Total</TableCell>
                            {showMovements && <TableCell className="text-right">{formatCurrency(totals.total_debit)}</TableCell>}
                            {showMovements && <TableCell className="text-right">{formatCurrency(totals.total_credit)}</TableCell>}
                            <TableCell className="text-right">{formatCurrency(netDr)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(netCr)}</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}