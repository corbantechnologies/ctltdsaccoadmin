"use client";

// GL account choices laid out like the Chart of Accounts: grouped by class
// (Assets, Liabilities, Equity, Income, Expenses), sorted by code, each showing
// code, name and whether it is current or non-current.
import { SelectGroup, SelectItem, SelectLabel } from "@/components/ui/select";

export const GL_CLASSES = [
  ["ASSET", "Assets"],
  ["LIABILITY", "Liabilities"],
  ["EQUITY", "Equity"],
  ["REVENUE", "Income"],
  ["EXPENSE", "Expenses"],
];

export function glGroups(accounts = []) {
  const list = (accounts || []).filter(Boolean);
  const known = new Set(GL_CLASSES.map(([k]) => k));
  const groups = GL_CLASSES.map(([key, label]) => ({
    key,
    label,
    accounts: list.filter((a) => (a.category || "").toUpperCase() === key),
  }));
  const other = list.filter((a) => !known.has((a.category || "").toUpperCase()));
  if (other.length) groups.push({ key: "OTHER", label: "Other", accounts: other });
  groups.forEach((g) => g.accounts.sort((a, b) => String(a.code).localeCompare(String(b.code), undefined, { numeric: true })));
  return groups.filter((g) => g.accounts.length);
}

export function glLabel(a) {
  const term = a.category === "ASSET" || a.category === "LIABILITY"
    ? (a.is_current_account === false ? " · Non-current" : " · Current")
    : "";
  return `${a.code} · ${a.name}${term}`;
}

/** Radix <Select> items. valueKey: which field the form stores (default "name"). */
export default function GLAccountItems({ accounts, valueKey = "name" }) {
  return glGroups(accounts).map((g) => (
    <SelectGroup key={g.key}>
      <SelectLabel className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">{g.label}</SelectLabel>
      {g.accounts.map((a) => (
        <SelectItem key={a.reference || a.id || a.code} value={String(a[valueKey])}>
          {glLabel(a)}
        </SelectItem>
      ))}
    </SelectGroup>
  ));
}

/** Native <select> options. */
export function GLAccountOptions({ accounts, valueKey = "name" }) {
  return glGroups(accounts).map((g) => (
    <optgroup key={g.key} label={g.label}>
      {g.accounts.map((a) => (
        <option key={a.reference || a.id || a.code} value={String(a[valueKey])}>
          {glLabel(a)}
        </option>
      ))}
    </optgroup>
  ));
}
