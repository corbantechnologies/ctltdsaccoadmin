"use client";

import { Field } from "formik";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { useFetchFeeTypes } from "@/hooks/feetypes/actions";

// Pricing, repayment and eligibility options any SACCO can combine:
// "1% per month, one payment after up to 5 months", "2x share capital",
// "instalment no more than half of net pay", "recovered by checkoff".
export const REPAYMENT_RULE_DEFAULTS = {
  interest_rate_per_month: false,
  repayment_structure: "Instalments",
  recovery_mode: "Direct",
  limit_saving_types: [],
  limit_fee_types: [],
  rule_net_pay_enabled: false,
  max_instalment_percent_of_net_pay: 50,
};

export function repaymentRuleValues(product = {}) {
  const out = {};
  Object.keys(REPAYMENT_RULE_DEFAULTS).forEach((k) => {
    const v = product?.[k];
    out[k] = v === null || v === undefined ? REPAYMENT_RULE_DEFAULTS[k] : v;
  });
  return out;
}

const RECOVERY_MODES = [
  ["Direct", "Member pays directly"],
  ["Checkoff", "Employer checkoff"],
  ["Salary", "From salary"],
  ["Checkoff or Salary", "Checkoff or salary"],
];

function toggle(list, name) {
  return list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
}

export default function RepaymentRules({ values, setFieldValue }) {
  const { data: savingTypes } = useFetchSavingsTypes();
  const { data: feeTypes } = useFetchFeeTypes();
  const flat = (values.interest_method || "Flat") === "Flat";
  const rate = Number(values.interest_rate || 0);

  return (
    <div className="space-y-4 rounded-lg border border-stone-200 p-4">
      <h3 className="border-b pb-2 text-sm font-semibold text-stone-800">Pricing, repayment and ability to pay</h3>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={values.interest_rate_per_month}
            onChange={(e) => setFieldValue("interest_rate_per_month", e.target.checked)}
          />
          <span>
            The interest rate is per month
            <span className="block text-xs text-stone-500">
              {flat
                ? `Flat: ${rate}% is charged for every month of the term (5 months = ${(rate * 5).toFixed(2)}%).`
                : `Reducing: ${rate}% a month = ${(rate * 12).toFixed(2)}% a year.`}
            </span>
          </span>
        </label>

        <div className="space-y-1">
          <Label className="text-xs">Repayment</Label>
          <Field as="select" name="repayment_structure" className="h-9 w-full rounded-md border border-stone-300 px-2 text-sm">
            <option value="Instalments">Instalments</option>
            <option value="Single Payment">One payment at the end of the term</option>
          </Field>
          <p className="text-xs text-stone-500">One payment: principal and all interest fall due together.</p>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Recovery mode</Label>
          <Field as="select" name="recovery_mode" className="h-9 w-full rounded-md border border-stone-300 px-2 text-sm">
            {RECOVERY_MODES.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Field>
          <p className="text-xs text-stone-500">Checkoff and salary loans appear on the monthly checkoff list.</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-stone-700">Savings the savings rules count</p>
        <p className="text-xs text-stone-500">
          For the savings multiplier and first-time rules above. Tick nothing to count every saving type that can guarantee.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {(savingTypes || []).map((t) => (
            <label key={t.reference} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={(values.limit_saving_types || []).includes(t.name)}
                onChange={() => setFieldValue("limit_saving_types", toggle(values.limit_saving_types || [], t.name))}
              />
              {t.name}
            </label>
          ))}
          {(feeTypes || []).filter((t) => t.is_transferable || t.can_exceed_limit).map((t) => (
            <label key={t.reference} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={(values.limit_fee_types || []).includes(t.name)}
                onChange={() => setFieldValue("limit_fee_types", toggle(values.limit_fee_types || [], t.name))}
              />
              {t.name} <span className="text-xs text-stone-400">(fee)</span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="flex items-start gap-2 text-sm md:col-span-2">
          <input
            type="checkbox"
            className="mt-1"
            checked={values.rule_net_pay_enabled}
            onChange={(e) => setFieldValue("rule_net_pay_enabled", e.target.checked)}
          />
          <span>
            Check ability to pay
            <span className="block text-xs text-stone-500">
              The application asks for the member&apos;s monthly net pay, and the instalment can&apos;t be more than the share below.
            </span>
          </span>
        </label>
        {values.rule_net_pay_enabled && (
          <div className="space-y-1">
            <Label className="text-xs">Highest instalment (% of net pay)</Label>
            <Field as={Input} type="number" step="0.01" min="1" max="100" name="max_instalment_percent_of_net_pay" className="text-sm" />
          </div>
        )}
      </div>
    </div>
  );
}
