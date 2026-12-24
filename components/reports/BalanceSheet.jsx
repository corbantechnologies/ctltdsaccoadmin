import React, { useRef, useState } from "react";
import MemberLoadingSpinner from "@/components/general/MemberLoadingSpinner";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFetchBalanceSheet } from "@/hooks/financials/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ExportExcelButton from "@/components/reports/ExportExcelButton";

export default function BalanceSheet() {
    const [asOfDate, setAsOfDate] = useState("");
    const reportRef = useRef(null);
    const [appliedDate, setAppliedDate] = useState("");
    const { data, isLoading, error } = useFetchBalanceSheet(appliedDate);

    const handleApply = () => {
        setAppliedDate(asOfDate);
    };

    if (isLoading) return <MemberLoadingSpinner />;
    if (error || !data) return <div className="p-12 text-center text-muted-foreground">Unable to load Balance Sheet</div>;

    const { assets, liabilities, equity, totals, as_of } = data;

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle>Balance Sheet</CardTitle>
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
                    <ExportExcelButton targetRef={reportRef} title="Balance Sheet" subtitle={`As of ${new Date(as_of).toLocaleDateString()}`} fileName={`balance-sheet-${as_of}`} />
                </div>
            </CardHeader>
            <CardContent className="space-y-8" ref={reportRef}>
                {/* Assets */}
                <div>
                    <h3 className="text-lg font-semibold mb-3 text-primary">Assets</h3>
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>Account</TableHead><TableHead className="text-right">Balance</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {assets.accounts.map((acc) => (
                                <TableRow key={acc.id}>
                                    <TableCell>{acc.name} <span className="text-xs text-muted-foreground">({acc.code})</span></TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(Math.abs(acc.balance))}</TableCell>
                                </TableRow>
                            ))}
                            <TableRow className="font-semibold bg-muted/70">
                                <TableCell>Total Assets</TableCell>
                                <TableCell className="text-right">{formatCurrency(assets.total)}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>

                {/* Liabilities */}
                <div>
                    <h3 className="text-lg font-semibold mb-3 text-primary">Liabilities</h3>
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>Account</TableHead><TableHead className="text-right">Balance</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {liabilities.accounts.map((acc) => (
                                <TableRow key={acc.id}>
                                    <TableCell>{acc.name} <span className="text-xs text-muted-foreground">({acc.code})</span></TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(Math.abs(acc.balance))}</TableCell>
                                </TableRow>
                            ))}
                            <TableRow className="font-semibold bg-muted/70">
                                <TableCell>Total Liabilities</TableCell>
                                <TableCell className="text-right">{formatCurrency(liabilities.total)}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>

                {/* Equity */}
                <div>
                    <h3 className="text-lg font-semibold mb-3 text-primary">Equity</h3>
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>Account</TableHead><TableHead className="text-right">Balance</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {equity.accounts.map((acc) => (
                                <TableRow key={acc.id}>
                                    <TableCell>{acc.name} <span className="text-xs text-muted-foreground">({acc.code})</span></TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(Math.abs(acc.balance))}</TableCell>
                                </TableRow>
                            ))}
                            <TableRow className="font-semibold bg-muted/70">
                                <TableCell>Current Period Net Income</TableCell>
                                <TableCell className="text-right">{formatCurrency(equity.current_period_net_income)}</TableCell>
                            </TableRow>
                            <TableRow className="font-semibold bg-muted/70">
                                <TableCell>Total Equity</TableCell>
                                <TableCell className="text-right">{formatCurrency(equity.total)}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>

                <div data-export-row className="pt-6 border-t flex justify-between text-lg font-semibold">
                    <span>Total Liabilities + Equity</span>
                    <span>{formatCurrency(totals.total_liabilities_and_equity)}</span>
                </div>
            </CardContent>
        </Card>
    );
}