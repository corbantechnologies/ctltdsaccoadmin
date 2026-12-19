"use client";

import React, { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// Fee accounts a payment can be recorded against: something is owed, or the
// fee type allows paying beyond what is owed (e.g. subscriptions, shares), or
// it is a monthly fee.
export function payableFeeAccounts(accounts = []) {
  return (accounts || []).filter((a) => {
    const balance = parseFloat(a.outstanding_balance) || 0;
    const canExceed = a.can_exceed_limit === true || a.fee_type_details?.can_exceed_limit === true;
    const monthly = a.fee_type_details?.frequency === "monthly";
    return (balance > 0 && !a.is_paid) || canExceed || monthly;
  });
}

const money = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function feeAccountLabel(a) {
  if (!a) return "";
  const who = [a.member_name, a.member].filter(Boolean).join(" · ");
  return `${who} — ${a.fee_type} (${a.account_number}) · Bal ${money(a.outstanding_balance)}`;
}

// Searchable fee account picker: type a member's name or number, the fee type
// or the account number.
export default function FeeAccountPicker({ value, onChange, accounts, disabled, placeholder = "Search member or account..." }) {
  const [open, setOpen] = useState(false);
  const selected = accounts?.find((a) => a.account_number === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between font-normal h-9 text-sm truncate", !selected && "text-muted-foreground")}
        >
          <span className="truncate">{selected ? feeAccountLabel(selected) : placeholder}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(32rem,90vw)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Name, member no, fee type or account..." />
          <CommandList>
            <CommandEmpty>No account found.</CommandEmpty>
            <CommandGroup>
              {accounts?.map((a) => (
                <CommandItem
                  key={a.id || a.reference || a.account_number}
                  value={`${a.member_name || ""} ${a.member || ""} ${a.account_number} ${a.fee_type}`}
                  onSelect={() => {
                    onChange(a.account_number);
                    setOpen(false);
                  }}
                  className="flex justify-between gap-2"
                >
                  <span className="min-w-0">
                    <span className="font-medium text-stone-900">{a.member_name || a.member}</span>
                    <span className="text-stone-500"> · {a.member} — {a.fee_type} ({a.account_number})</span>
                    <span className="text-stone-500"> · Bal {money(a.outstanding_balance)}</span>
                  </span>
                  {value === a.account_number && <Check className="h-4 w-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
