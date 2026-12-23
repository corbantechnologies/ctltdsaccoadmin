"use client";

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { useFetchFeeTypes } from "@/hooks/feetypes/actions";
import { downloadAccountsListCSV } from "@/services/transactions";

const STATUSES = ["Active", "Exiting", "Exited", "Deceased"];
const names = (data) => (data?.results || data || []).map((t) => t.name).filter(Boolean);

function Picks({ label, options, value, onChange, noneLabel }) {
  const toggle = (name) => onChange(value.includes(name) ? value.filter((v) => v !== name) : [...value, name]);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-stone-800">{label}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {options.map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm">
            <Checkbox checked={value.includes(name)} onCheckedChange={() => toggle(name)} />
            {name}
          </label>
        ))}
        {noneLabel && (
          <label className="flex items-center gap-2 text-sm text-stone-500">
            <Checkbox checked={value.includes("none")} onCheckedChange={() => onChange(value.includes("none") ? [] : ["none"])} />
            {noneLabel}
          </label>
        )}
      </div>
      <p className="text-xs text-stone-500">Nothing ticked means all of them.</p>
    </fieldset>
  );
}

// The accounts list download, with filters: which saving and fee type
// columns, which members, and optionally each member's current balances.
// It is still a combined bulk upload template (balance columns are ignored
// by the upload).
export default function DownloadAccountsListPage() {
  const token = useAxiosAuth();
  const { data: savingTypes } = useFetchSavingsTypes();
  const { data: feeTypes } = useFetchFeeTypes();
  const [saving, setSaving] = useState([]);
  const [fees, setFees] = useState([]);
  const [statuses, setStatuses] = useState(["Active"]);
  const [balance, setBalance] = useState("");
  const [withBalances, setWithBalances] = useState(false);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const params = {};
      if (saving.length) params.saving_types = saving.join(",");
      if (fees.length) params.fee_types = fees.join(",");
      if (statuses.length) params.status = statuses.join(",");
      if (balance) params.balance = balance;
      if (withBalances) params.include_balances = 1;
      if (search.trim()) params.search = search.trim();
      await downloadAccountsListCSV(token, params);
      toast.success("Download started");
    } catch {
      toast.error("Download failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Link href="/sacco-admin/transactions" className="text-sm text-stone-500 flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Accounts List
      </Link>
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Download accounts list</h1>
        <p className="text-sm text-stone-500">
          Choose the columns and members you want. The file can be filled in and uploaded with Bulk CSV Upload.
        </p>
      </div>

      <Picks label="Saving types" options={names(savingTypes)} value={saving} onChange={setSaving} noneLabel="No saving types" />
      <Picks label="Fee types" options={names(feeTypes)} value={fees} onChange={setFees} noneLabel="No fee types" />
      <Picks label="Members with status" options={STATUSES} value={statuses} onChange={setStatuses} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="balance">Savings balance in the chosen types</Label>
          <select id="balance" value={balance} onChange={(e) => setBalance(e.target.value)}
            className="h-9 w-full rounded-md border border-stone-300 bg-white px-2 text-sm">
            <option value="">Any</option>
            <option value="with">Only members with a balance</option>
            <option value="without">Only members with no balance</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="search">Member number or name</Label>
          <Input id="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Optional" />
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <Checkbox checked={withBalances} onCheckedChange={(v) => setWithBalances(!!v)} className="mt-0.5" />
        <span>
          Add each member&apos;s current balances
          <span className="block text-xs text-stone-500">
            Adds a Balance column per saving type and a Paid So Far column per fee type. The upload ignores them.
          </span>
        </span>
      </label>

      <Button size="sm" onClick={download} disabled={busy}>
        <FileDown className="h-4 w-4 mr-2" /> {busy ? "Preparing..." : "Download CSV"}
      </Button>
    </div>
  );
}
