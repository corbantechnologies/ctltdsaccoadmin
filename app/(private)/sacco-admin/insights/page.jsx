"use client";

import Link from "next/link";
import {
  AlertTriangle, BellRing, Calculator, FileCheck2, HeartPulse, MessageSquareText, Sparkles, TrendingUp,
} from "lucide-react";
import { InsightHeader } from "@/components/insights/parts";
import { useAskStatus } from "@/hooks/insights/actions";

const ITEMS = [
  { href: "/sacco-admin/insights/ask", icon: MessageSquareText, title: "Ask the platform",
    text: "Type a question in plain words, such as \u201cWhich members haven't saved since October?\u201d", ask: true },
  { href: "/sacco-admin/insights/health", icon: HeartPulse, title: "Onboarding health check",
    text: "Compare members, savings, fees and loans with your own records, and find gaps before you go live." },
  { href: "/sacco-admin/insights/unusual", icon: AlertTriangle, title: "Unusual transactions",
    text: "Amounts far above a member's usual, the same payment recorded twice, and future dates." },
  { href: "/sacco-admin/insights/early-warning", icon: BellRing, title: "Arrears early warning",
    text: "Loans not overdue yet that show signs they soon will be, so you can call the member first." },
  { href: "/sacco-admin/insights/forecast", icon: TrendingUp, title: "Cash flow forecast",
    text: "Money expected in and out over the next months, to plan how much you can lend." },
  { href: "/sacco-admin/insights/simulator", icon: Calculator, title: "Dividend & interest simulator",
    text: "Try rates on shares and deposits and see the cost against the year's surplus, before the AGM." },
  { href: "/sacco-admin/insights/remittance", icon: FileCheck2, title: "Remittance check",
    text: "For members who pay through an employer or another payer: compare what was sent with what was due." },
];

export default function InsightsPage() {
  const { data: ask } = useAskStatus();
  return (
    <div className="w-full space-y-6">
      <InsightHeader icon={Sparkles} title="Insights" back={false}>
        Tools that read your records and point out what needs attention. They never change anything.
        The loan risk score shows on each loan application, and every upload can now map your own columns.
      </InsightHeader>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ITEMS.map(({ href, icon: Icon, title, text, ask: isAsk }) => (
          <Link key={href} href={href}
            className="group rounded-lg border border-stone-200 bg-white p-4 transition hover:border-stone-300 hover:shadow-sm">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-stone-500 group-hover:text-stone-800" />
              <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
              {isAsk && ask && !ask.available && (
                <span className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-500">Off</span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-stone-500">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
