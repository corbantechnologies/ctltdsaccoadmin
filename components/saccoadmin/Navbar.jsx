"use client";
import { SACCO_CONFIG } from "@/lib/sacco-config";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { endSession } from "@/lib/signout";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  BookOpen,
  ClipboardCheck,
  Building2,
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  Coins,
  FileBarChart,
  FileText,
  Gauge,
  HandCoins,
  History,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  ListTree,
  LogOut,
  Menu as MenuIcon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Tags,
  UploadCloud,
  UserCog,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  Wrench,
  FileSpreadsheet,
  X as XIcon,
  Undo2,
  Sparkles,
} from "lucide-react";
import SupportCount from "@/components/support/SupportCount";
import ApprovalsCount from "@/components/approvals/ApprovalsCount";
import SetupModeBanner from "@/components/setupmode/SetupModeBanner";
import { canOpen, useAccess } from "@/lib/access";

// ─── Sidebar state (hidden on wide screens, remembered in this browser) ───────
export const SidebarContext = createContext({ isCollapsed: false, toggle: () => {} });
export const useSidebar = () => useContext(SidebarContext);

export function SidebarProvider({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try { return typeof window !== "undefined" && JSON.parse(localStorage.getItem("sacco-admin-sidebar-collapsed") || "false"); } catch { return false; }
  });
  const toggle = () =>
    setIsCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem("sacco-admin-sidebar-collapsed", JSON.stringify(next)); } catch {}
      return next;
    });
  return <SidebarContext.Provider value={{ isCollapsed, toggle }}>{children}</SidebarContext.Provider>;
}

// ─── Menu ──────────────────────────────────────────────────────────────────────
// Built when the menu renders, so it follows the SACCO Settings switches.
const getSections = () => [
  {
    section: null,
    items: [
      { label: "Dashboard", href: "/sacco-admin/dashboard", icon: LayoutDashboard },
      { label: "Approvals", href: "/sacco-admin/approvals", icon: ClipboardCheck, count: "approvals" },
      ...(SACCO_CONFIG.enableInsights ? [{ label: "Insights", href: "/sacco-admin/insights", icon: Sparkles }] : []),
      { label: "Support Desk", href: "/sacco-admin/support", icon: LifeBuoy, count: "support" },
      { label: "Members", href: "/sacco-admin/members", icon: Users },
      { label: "Member Exits", href: "/sacco-admin/member-exits", icon: LogOut },
    ],
  },
  {
    section: "Savings",
    items: [
      { label: "Savings Accounts", href: "/sacco-admin/saving-accounts", icon: PiggyBank },
      { label: "Deposits", href: "/sacco-admin/saving-deposits", icon: ArrowDownToLine },
      ...(SACCO_CONFIG.enableWithdrawals ? [{ label: "Withdrawals", href: "/sacco-admin/withdrawals", icon: Wallet }] : []),
      { label: "Payout Runs", href: "/sacco-admin/payouts", icon: HandCoins },
      { label: "Savings Types", href: "/sacco-admin/setup/saving-types", icon: Tags },
    ],
  },
  {
    section: "Fees",
    items: [
      { label: "Fee Accounts", href: "/sacco-admin/fee-payments", icon: Receipt },
      { label: "Fee Types", href: "/sacco-admin/setup/feetypes", icon: Tags },
    ],
  },
  {
    section: "Loans",
    items: [
      { label: "Loans", href: "/sacco-admin/loans", icon: Landmark },
      { label: "Loan Applications", href: "/sacco-admin/loan-applications", icon: FileText },
      { label: "Bulk Repayments", href: "/sacco-admin/loans/repayments/upload", icon: HandCoins },
      { label: "Checkoff", href: "/sacco-admin/loans/checkoff", icon: FileSpreadsheet },
      { label: "Loan Products", href: "/sacco-admin/setup/loan-products", icon: Package },
      { label: "Onboard Existing Loans", href: "/sacco-admin/onboarding/loans", icon: HandCoins },
    ],
  },
  {
    section: "Accounting",
    items: [
      { label: "Accounting", href: "/sacco-admin/accounting", icon: Gauge, exact: true },
      { label: "Reports", href: "/sacco-admin/reports", icon: FileBarChart },
      ...(SACCO_CONFIG.enableAccounting
        ? [
            { label: "Reconciliation", href: "/sacco-admin/accounting/reconciliation", icon: Scale },
            { label: "Month-end & Provisions", href: "/sacco-admin/accounting/month-end", icon: CalendarCheck },
            { label: "Suspense", href: "/sacco-admin/accounting/suspense", icon: ArrowLeftRight },
            { label: "Periods & Year-end", href: "/sacco-admin/accounting/periods", icon: CalendarRange },
            { label: "Dividends", href: "/sacco-admin/accounting/dividends", icon: Coins },
            { label: "Opening Balances", href: "/sacco-admin/accounting/opening-balances", icon: BookOpen },
            { label: "Accounting Settings", href: "/sacco-admin/accounting/settings", icon: SlidersHorizontal },
          ]
        : []),
      { label: "GL Accounts", href: "/sacco-admin/setup/gl-accounts", icon: ListTree },
      { label: "Payment Accounts", href: "/sacco-admin/setup/payment-accounts", icon: Wallet },
      { label: "Transactions", href: "/sacco-admin/transactions", icon: ArrowLeftRight },
      { label: "Upload History", href: "/sacco-admin/uploads", icon: History },
      { label: "Bulk Reversals", href: "/sacco-admin/reversals", icon: Undo2 },
    ],
  },
  {
    section: "Setup",
    items: [
      { label: "SACCO Profile & Settings", href: "/sacco-admin/sacco-profile", icon: Building2 },
      { label: "Staff & Roles", href: "/sacco-admin/staff", icon: UserCog },
      { label: "Onboarding", href: "/sacco-admin/onboarding", icon: UserPlus, exact: true },
      { label: "Setup Mode", href: "/sacco-admin/setup-mode", icon: Wrench },
      { label: "Platform Setup", href: "/sacco-admin/setup", icon: Wrench, exact: true },
    ],
  },
  {
    section: "Me",
    items: [
      { label: "My Profile", href: "/sacco-admin/personal", icon: UserRound, exact: true },
      { label: "Guarantor Profile", href: "/sacco-admin/personal/guarantorprofile", icon: ShieldCheck },
      { label: "Account Settings", href: "/sacco-admin/settings", icon: Settings },
      { label: "Help & Guide", href: "/sacco-admin/guide", icon: BookOpen },
    ],
  },
];

const FOLDED_KEY = "sacco-admin-folded-sections";

function Nav({ onNavigate }) {
  const pathname = usePathname() || "";
  const [folded, setFolded] = useState(() => {
    try { return typeof window !== "undefined" ? JSON.parse(localStorage.getItem(FOLDED_KEY) || "[]") : []; } catch { return []; }
  });
  const fold = (name) =>
    setFolded((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      try { localStorage.setItem(FOLDED_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  const access = useAccess();
  // Staff users see only the pages their role allows.
  const sections = getSections()
    .map((s) => ({ ...s, items: s.items.filter((i) => canOpen(access, i.href)) }))
    .filter((s) => s.items.length > 0);
  const all = sections.flatMap((s) => s.items);
  // The longest matching address wins, so "Loans" isn't lit up on "Loan Products".
  const active = all
    .filter((i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="space-y-3 p-3">
      {sections.map(({ section, items }) => {
        const isFolded = section && folded.includes(section) && !items.some((i) => i.href === active);
        return (
          <div key={section || "main"} className="space-y-0.5">
            {section && (
              <button type="button" onClick={() => fold(section)}
                className="flex w-full items-center justify-between rounded py-0.5 pl-3 pr-1 text-xs font-medium uppercase tracking-wide text-stone-400 hover:text-stone-600">
                {section}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isFolded ? "-rotate-90" : ""}`} />
              </button>
            )}
            {!isFolded && items.map(({ label, href, icon: Icon, count }) => (
              <Link key={href} href={href} onClick={onNavigate}
                className={`flex items-center gap-2.5 rounded-md py-2 pl-3 pr-2 text-sm ${
                  href === active
                    ? "bg-[color-mix(in_srgb,var(--primary)_10%,white)] font-medium text-[color-mix(in_srgb,var(--primary)_85%,black)]"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {count === "support" && <SupportCount />}
                {count === "approvals" && <ApprovalsCount />}
              </Link>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

function UserMenu() {
  const { data } = useSession();
  const access = useAccess();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", esc); };
  }, [open]);
  const user = data?.user || {};
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.member_no || "";
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="relative" ref={box}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-stone-700 hover:bg-stone-100">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--primary)_14%,white)] text-xs font-semibold text-[color-mix(in_srgb,var(--primary)_85%,black)]">
          {initials || <UserRound className="h-4 w-4" />}
        </span>
        <span className="max-w-40 truncate max-sm:hidden">{name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-stone-400 max-sm:hidden" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-1 w-56 rounded-md border border-stone-200 bg-white p-1 shadow-lg">
          <div className="border-b border-stone-100 px-3 py-2">
            <p className="truncate text-sm font-medium text-stone-900">{name}</p>
            <p className="truncate text-xs text-stone-500">{user.member_no}{user.email ? ` · ${user.email}` : ""}</p>
            {access.isStaff && (
              <p className="mt-1 truncate text-xs text-stone-500">
                Staff · {access.role || "No role"}
                {access.expiresOn ? ` · until ${new Date(access.expiresOn).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
              </p>
            )}
          </div>
          {!access.isStaff && (
            <Link href="/sacco-admin/personal" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded px-3 py-2 text-sm text-stone-700 hover:bg-stone-100">
              <UserRound className="h-4 w-4" /> My profile
            </Link>
          )}
          <Link href="/sacco-admin/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded px-3 py-2 text-sm text-stone-700 hover:bg-stone-100">
            <Settings className="h-4 w-4" /> Account settings
          </Link>
          <button type="button" onClick={() => endSession(data?.user?.token)} className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function Brand() {
  const { isStaff } = useAccess();
  const logo = SACCO_CONFIG.logoSmallUrl || SACCO_CONFIG.logoUrl;
  return (
    <Link href="/sacco-admin/dashboard" className="flex min-w-0 items-center gap-2">
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-7 w-7 shrink-0 rounded object-contain" />
      )}
      <span className="truncate text-[15px] font-semibold text-stone-900">{SACCO_CONFIG.shortName || SACCO_CONFIG.name}</span>
      <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 max-sm:hidden">{isStaff ? "Staff" : "Admin"}</span>
    </Link>
  );
}

// ─── Pages a staff user's role doesn't cover ─────────────────────────────────
function PageGuard({ children }) {
  const pathname = usePathname() || "";
  const access = useAccess();
  if (access.loading || canOpen(access, pathname)) return children;
  return (
    <div className="w-full">
      <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center shadow-sm">
        <ShieldCheck className="mx-auto h-8 w-8 text-stone-300" />
        <p className="mt-3 font-medium text-stone-800">Your role doesn&apos;t include this page</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
          You&apos;re signed in as staff ({access.role || "no role"}). Ask your SACCO admin if you need access to this part of the portal.
        </p>
        <Link href="/sacco-admin/dashboard" className="mt-5 inline-flex rounded-md border border-stone-200 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
          Go to the dashboard
        </Link>
      </div>
    </div>
  );
}

// ─── The shell: a white top bar, and the menu down the left ───────────────────
export default function SaccoAdminNavbar({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isCollapsed, toggle } = useSidebar();

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 sm:px-4 print:hidden">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button className="rounded p-1.5 text-stone-600 hover:bg-stone-100 md:hidden" onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Menu"} aria-expanded={menuOpen}>
            {menuOpen ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
          <button className="hidden rounded p-1.5 text-stone-600 hover:bg-stone-100 md:inline-flex" onClick={toggle}
            aria-label={isCollapsed ? "Show the menu" : "Hide the menu"} title={isCollapsed ? "Show the menu" : "Hide the menu"}>
            {isCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
          <Brand />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link href="/sacco-admin/guide" className="rounded-md px-2.5 py-1.5 text-sm text-stone-600 hover:bg-stone-100 max-md:hidden">Guide</Link>
          <UserMenu />
        </div>
      </header>

      <div className="flex">
        {!isCollapsed && (
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto border-r border-stone-200 bg-white md:block print:hidden">
            <Nav />
          </aside>
        )}
        {menuOpen && (
          <div className="fixed inset-0 top-14 z-40 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-stone-900/30" onClick={() => setMenuOpen(false)} />
            <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-stone-200 bg-white shadow-xl">
              <Nav onNavigate={() => setMenuOpen(false)} />
            </aside>
          </div>
        )}
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6 lg:px-8 print:p-0">
          <SetupModeBanner href="/sacco-admin/setup-mode" />
          <PageGuard>{children}</PageGuard>
        </main>
      </div>
    </>
  );
}
