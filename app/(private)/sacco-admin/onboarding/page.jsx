"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { 
    CheckCircle2, 
    ArrowRight, 
    Building2, 
    Wallet, 
    BadgePercent, 
    PiggyBank, 
    HandCoins,
    HelpCircle,
    Download,
    Users,
    FileSpreadsheet,
    ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { generateMigrationChecklist } from "@/lib/pdf-generator";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";

export default function MigrationHub() {
    const router = useRouter();
    // Templates are admin-only on the API, so every download must send the login token.
    const auth = useAxiosAuth();

    const handleDownloadChecklist = () => {
        generateMigrationChecklist();
    };


    const phases = [
        {
            id: "foundation",
            title: "Phase 1: Foundation",
            description: "System configuration and financial rules.",
            icon: Building2,
            steps: [
                { title: "General Ledger", icon: Building2, href: "/sacco-admin/setup/gl-accounts", desc: "Define your Chart of Accounts." },
                { title: "Payment Accounts", icon: Wallet, href: "/sacco-admin/setup/payment-accounts", desc: "Link Bank & M-Pesa accounts." },
                { title: "Member Fields", icon: Users, href: "/sacco-admin/setup/member-fields", desc: "Configure dynamic onboarding attributes (Payroll No, Route Code, etc)." },
                { title: "Fee Types", icon: BadgePercent, href: "/sacco-admin/setup/feetypes", desc: "Registration & service charges." },
                { title: "Loan Products", icon: HandCoins, href: "/sacco-admin/setup/loan-products", desc: "Lending rules, savings multipliers, and first-time loan limits." },
                { title: "Saving Products", icon: PiggyBank, href: "/sacco-admin/setup/saving-types", desc: "Deposit schemes & collateral rules." },
            ]
        },
        {
            id: "data",
            title: "Phase 2: Member Migration",
            description: "Bringing your member register into the system.",
            icon: Users,
            steps: [
                { title: "Turn on Setup Mode", icon: ShieldCheck, href: "/sacco-admin/setup-mode", desc: "Pause automatic member emails while you enter existing records. Choose who gets activation links when you close it." },
                { title: "Member Import", icon: Users, href: "/sacco-admin/members", desc: "Invite single members, use the 15-member bulk form, or upload a CSV." },
            ]
        },
        {
            id: "balances",
            title: "Phase 3: Savings & Fees",
            description: "Migrating opening savings and unpaid fees.",
            icon: PiggyBank,
            steps: [
                { title: "Savings Migration", icon: PiggyBank, href: "/sacco-admin/saving-deposits", desc: "Post single deposits, batch forms, or bulk CSV uploads." },
                { title: "Fee Migration", icon: BadgePercent, href: "/sacco-admin/fee-payments", desc: "Record single fees, batch forms, or bulk CSV uploads." },
            ]
        },

        {
            id: "loans",
            title: "Phase 4: Loan Migration",
            description: "Moving active loans into the system.",
            icon: HandCoins,
            steps: [
                { title: "Onboard Existing Loans", icon: HandCoins, href: "/sacco-admin/onboarding/loans", desc: "Three methods: full history, original loan plus total paid to date, or balance forward. Check the file before saving." },
                { title: "Post Loan Opening Balances", icon: ShieldCheck, href: "/sacco-admin/onboarding/loans", desc: "For paid-to-date and balance-forward loans: brings the principal owed at the cut-off into the GL, against Opening Balance Equity." },
            ]
        },
        {
            id: "reports",
            title: "Phase 5: Validation",
            description: "Verifying your migration with reports.",
            icon: ShieldCheck,
            steps: [
                { title: "Sacco Reports", icon: ShieldCheck, href: "/sacco-admin/reports", desc: "Balance Sheets, P&L, and Portfolio summaries." },
                { title: "Member Audit", icon: Users, href: "/sacco-admin/members", desc: "Verify individual statements and history." },
            ]
        }
    ];



    return (
        <div className="w-full space-y-8">
            {/* Header Section */}
            <div className="space-y-2">
                <div className="flex items-center gap-2 text-[var(--accent)] font-semibold text-sm uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" />
                    Admin Onboarding Center
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-stone-900">
                    System Migration Hub
                </h1>
                <p className="text-stone-600 text-lg max-w-2xl">
                    Follow this structured path to move your SACCO from manual records or old software to our platform.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Roadmap */}
                <div className="lg:col-span-2 space-y-8">
                    {phases.map((phase) => (
                        <Card key={phase.id} className="border-none shadow-sm overflow-hidden bg-white">
                            <CardHeader className="bg-stone-50/50 border-b pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded shadow-sm">
                                        <phase.icon className="w-6 h-6 text-[var(--accent)]" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl">{phase.title}</CardTitle>
                                        <CardDescription>{phase.description}</CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="divide-y divide-stone-100">
                                    {phase.steps.map((step, idx) => (
                                        <div 
                                            key={idx} 
                                            className="p-4 hover:bg-stone-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer"
                                            onClick={() => router.push(step.href)}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="flex-shrink-0 flex flex-col items-center justify-center w-8 h-8 rounded bg-stone-100 text-stone-500 text-xs font-semibold">
                                                    {idx + 1}
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-stone-800 flex items-center gap-2">
                                                        {step.title}
                                                        <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0 hidden sm:inline" />
                                                    </h3>
                                                    <p className="text-sm text-stone-500">{step.desc}</p>
                                                </div>
                                            </div>
                                            <Button variant="ghost" size="sm" className="text-[var(--accent)] group-hover:bg-white group-hover:shadow-sm w-full sm:w-auto">
                                                Configure
                                            </Button>
                                        </div>

                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Sidebar Resources */}
                <div className="space-y-6">
                    <Card className="border-[var(--accent)]/20 bg-[var(--accent)]/5">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <HelpCircle className="w-5 h-5 text-[var(--accent)]" />
                                Need Help?
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-stone-600">
                                Migration can be complex. We recommend cleaning your data in Excel before attempting a bulk upload.
                            </p>
                            <Button variant="outline" 
                                className="w-full gap-2"
                                onClick={handleDownloadChecklist}
                            >
                                <Download className="w-4 h-4" /> Download Migration Checklist
                            </Button>

                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Import Templates</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div 
                                className="flex items-center justify-between p-3 rounded border hover:bg-stone-50 cursor-pointer transition-colors"
                                onClick={async () => {
                                    try {
                                        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/auth/new-members/bulk-create/template/download/`, { headers: auth.headers });
                                        if (!response.ok) throw new Error(`Template download failed (${response.status})`);
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'member_migration_template.csv';
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                        console.error("Failed to download template", error);
                                        toast.error("Could not download the template. Please sign in again and retry.");
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    <span className="text-sm font-medium">Member Register</span>
                                </div>
                                <Download className="w-4 h-4 text-stone-400" />
                            </div>
                            <div 
                                className="flex items-center justify-between p-3 rounded border hover:bg-stone-50 cursor-pointer transition-colors"
                                onClick={async () => {
                                    try {
                                        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/savingsdeposits/bulk/template/`, { headers: auth.headers });
                                        if (!response.ok) throw new Error(`Template download failed (${response.status})`);
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'savings_migration_template.csv';
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                        console.error("Failed to download template", error);
                                        toast.error("Could not download the template. Please sign in again and retry.");
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    <span className="text-sm font-medium">Savings Balances</span>
                                </div>
                                <Download className="w-4 h-4 text-stone-400" />
                            </div>
                            <div 
                                className="flex items-center justify-between p-3 rounded border hover:bg-stone-50 cursor-pointer transition-colors"
                                onClick={async () => {
                                    try {
                                        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/feepayments/bulk/template/`, { headers: auth.headers });
                                        if (!response.ok) throw new Error(`Template download failed (${response.status})`);
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'fee_migration_template.csv';
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                        console.error("Failed to download template", error);
                                        toast.error("Could not download the template. Please sign in again and retry.");
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    <span className="text-sm font-medium">Fee Payments</span>
                                </div>
                                <Download className="w-4 h-4 text-stone-400" />
                            </div>
                            <div 
                                className="flex items-center justify-between p-3 rounded border hover:bg-stone-50 cursor-pointer transition-colors"
                                onClick={async () => {
                                    try {
                                        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/loanapplications/admin/bulk/template/`, { headers: auth.headers });
                                        if (!response.ok) throw new Error(`Template download failed (${response.status})`);
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'loan_applications_bulk_template.csv';
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                        console.error("Failed to download template", error);
                                        toast.error("Could not download the template. Please sign in again and retry.");
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    <span className="text-sm font-medium">Existing Loans (methods 1 and 2)</span>
                                </div>
                                <Download className="w-4 h-4 text-stone-400" />
                            </div>
                            <div
                                className="flex items-center justify-between p-3 rounded border hover:bg-stone-50 cursor-pointer transition-colors"
                                onClick={async () => {
                                    try {
                                        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/loanapplications/admin/balance-forward/template/`, { headers: auth.headers });
                                        if (!response.ok) throw new Error(`Template download failed (${response.status})`);
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'loan_balance_forward_template.csv';
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                        console.error("Failed to download template", error);
                                        toast.error("Could not download the template. Please sign in again and retry.");
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    <span className="text-sm font-medium">Loan Balances Forward (method 3)</span>
                                </div>
                                <Download className="w-4 h-4 text-stone-400" />
                            </div>



                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
