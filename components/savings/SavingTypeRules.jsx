"use client";

import { Field } from "formik";
import { Label } from "@/components/ui/label";

// What members may do with money of this saving type. Shared by the create
// and edit forms.
export const SAVING_TYPE_RULE_DEFAULTS = {
  is_withdrawable: true,
  refundable_on_exit: true,
  allow_payouts: false,
};

const RULES = [
  {
    name: "is_withdrawable",
    label: "Members can withdraw it",
    hint: "When withdrawals are on. Untick for share capital and holiday savings.",
  },
  {
    name: "refundable_on_exit",
    label: "Paid back when a member leaves",
    hint: "Untick for share capital, which is transferred to another member instead.",
  },
  {
    name: "allow_payouts",
    label: "Allow payout runs",
    hint: "Pay out or move it for many members at once, e.g. holiday savings at year end.",
  },
];

export default function SavingTypeRules() {
  return (
    <div className="space-y-2 rounded-md border border-stone-200 p-3">
      <p className="text-xs font-medium text-stone-700">Rules</p>
      {RULES.map((r) => (
        <div key={r.name} className="flex items-start gap-2">
          <Field
            type="checkbox"
            id={r.name}
            name={r.name}
            className="mt-0.5 h-4 w-4 rounded border-stone-300"
          />
          <div>
            <Label htmlFor={r.name} className="text-sm">{r.label}</Label>
            <p className="text-xs text-stone-500">{r.hint}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function savingTypeRuleValues(savingType) {
  return {
    is_withdrawable: savingType?.is_withdrawable ?? true,
    refundable_on_exit: savingType?.refundable_on_exit ?? true,
    allow_payouts: savingType?.allow_payouts ?? false,
  };
}
