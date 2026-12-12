"use client";

import { Field } from "formik";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

export const INSURANCE_DEFAULTS = {
  insurance_enabled: false,
  insurance_provider: "",
  insurance_method: "Percentage",
  insurance_rate: 0,
  insurance_fixed_amount: 0,
  insurance_term_factor: 0,
  insurance_base_factor: 0,
  insurance_divisor: 100,
  insurance_min_premium: 0,
  insurance_levy_rate: 0,
  insurance_collection: "Spread",
  gl_insurance_payable: "",
  // Not insurance, but kept with these fields so both product forms carry it.
  round_instalments_up: false,
};

/** Pick the insurance fields from a loan product for a form's initial values. */
export function insuranceValues(product = {}) {
  const out = {};
  Object.keys(INSURANCE_DEFAULTS).forEach((k) => {
    const v = product?.[k];
    out[k] = v === null || v === undefined ? INSURANCE_DEFAULTS[k] : v;
  });
  return out;
}

/** Same premium rule as the API (loanproducts/insurance.py), for the live example. */
export function insurancePreview(v, principal = 100000, months = 12) {
  if (!v.insurance_enabled) return null;
  const n = (x) => Number(x) || 0;
  let premium;
  if (v.insurance_method === "Fixed") premium = n(v.insurance_fixed_amount);
  else if (v.insurance_method === "PercentagePerMonth") premium = (principal * n(v.insurance_rate) / 100) * months;
  else if (v.insurance_method === "Formula") {
    if (n(v.insurance_divisor) <= 0) return null;
    premium = ((n(v.insurance_term_factor) * months + n(v.insurance_base_factor)) * principal) / n(v.insurance_divisor);
  } else premium = (principal * n(v.insurance_rate)) / 100;
  if (n(v.insurance_min_premium) > 0 && premium < n(v.insurance_min_premium)) premium = n(v.insurance_min_premium);
  premium = Math.round(premium * 100) / 100;
  const levy = Math.round(premium * n(v.insurance_levy_rate)) / 100;
  const total = premium + levy;
  const perInstalment = v.insurance_collection === "FirstInstalment" ? total : total / months;
  return { premium, levy, total, perInstalment };
}

/** Prepare the insurance fields for the API. */
export function insurancePayload(payload) {
  if (!payload.gl_insurance_payable) payload.gl_insurance_payable = null;
  if (payload.interest_method && payload.interest_method !== "Flat") payload.round_instalments_up = false;
  return payload;
}

const METHOD_HELP = {
  Percentage: "Premium = principal × rate %, charged once.",
  PercentagePerMonth: "Premium = principal × rate % × months of the term.",
  Fixed: "The same premium on every loan.",
  Formula: "Premium = (term factor × months + base factor) × principal ÷ divisor. Use this for an insurer's own table.",
};

function NumberField({ name, label, step = "0.01", placeholder }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name} className="text-xs text-stone-700 font-medium">{label}</Label>
      <Field as={Input} type="number" step={step} id={name} name={name} placeholder={placeholder} className="border-stone-300 bg-white text-sm" />
    </div>
  );
}

export default function InsuranceFields({ values, setFieldValue, glAccounts = [], isLoadingGL, number = 4 }) {
  const preview = insurancePreview(values);
  const liabilities = (glAccounts || []).filter((a) => !a.category || a.category === "LIABILITY");

  return (
    <>
    <div className="bg-stone-50/60 p-4 border border-stone-200 rounded-lg space-y-4">
      <div className="flex items-center justify-between border-b pb-2">
        <h3 className="text-sm font-semibold text-stone-800">{number}. Loan Insurance (Optional)</h3>
        <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={!!values.insurance_enabled}
            onChange={(e) => setFieldValue("insurance_enabled", e.target.checked)}
            className="h-4 w-4"
          />
          Charge insurance on these loans
        </label>
      </div>

      {!values.insurance_enabled ? (
        <p className="text-xs text-stone-500">
          Turn this on if the SACCO collects a credit life insurance premium with each loan. The premium is added to the
          instalments and paid over to the insurer; it is not SACCO income.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="insurance_provider" className="text-xs text-stone-700 font-medium">Insurer / cover name</Label>
              <Field as={Input} id="insurance_provider" name="insurance_provider" placeholder="e.g. MEPIP" className="border-stone-300 bg-white text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-stone-700 font-medium">How the premium is worked out</Label>
              <Select value={values.insurance_method} onValueChange={(v) => setFieldValue("insurance_method", v)}>
                <SelectTrigger className="border-stone-300 bg-white text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Percentage">Percentage of principal</SelectItem>
                  <SelectItem value="PercentagePerMonth">Percentage per month of the term</SelectItem>
                  <SelectItem value="Fixed">Fixed amount per loan</SelectItem>
                  <SelectItem value="Formula">Insurer formula</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-stone-500">{METHOD_HELP[values.insurance_method]}</p>
            </div>

            {(values.insurance_method === "Percentage" || values.insurance_method === "PercentagePerMonth") && (
              <NumberField name="insurance_rate" label={values.insurance_method === "Percentage" ? "Rate (% of principal)" : "Rate (% per month)"} step="0.0001" />
            )}
            {values.insurance_method === "Fixed" && <NumberField name="insurance_fixed_amount" label="Premium per loan (KES)" />}
            {values.insurance_method === "Formula" && (
              <div className="grid grid-cols-3 gap-2">
                <NumberField name="insurance_term_factor" label="Term factor" step="0.0001" placeholder="5.03" />
                <NumberField name="insurance_base_factor" label="Base factor" step="0.0001" placeholder="3.03" />
                <NumberField name="insurance_divisor" label="Divisor" step="0.0001" placeholder="6000" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <NumberField name="insurance_min_premium" label="Minimum premium (KES, 0 = none)" />
              <NumberField name="insurance_levy_rate" label="Levy (% of premium)" step="0.0001" placeholder="0.25" />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs text-stone-700 font-medium">Collected</Label>
              <Select value={values.insurance_collection} onValueChange={(v) => setFieldValue("insurance_collection", v)}>
                <SelectTrigger className="border-stone-300 bg-white text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Spread">Spread evenly over the instalments</SelectItem>
                  <SelectItem value="FirstInstalment">All with the first instalment</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-stone-700 font-medium">Insurance payable GL account (Liability)</Label>
              <Select
                value={values.gl_insurance_payable || "__auto"}
                onValueChange={(v) => setFieldValue("gl_insurance_payable", v === "__auto" ? "" : v)}
                disabled={isLoadingGL}
              >
                <SelectTrigger className="border-stone-300 bg-white text-sm">
                  <SelectValue placeholder={isLoadingGL ? "Loading..." : "Select account"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__auto">Create &quot;Loan Insurance Premium Payable&quot; for me</SelectItem>
                  {liabilities.map((acc) => (
                    <SelectItem key={acc.reference || acc.name} value={acc.name}>
                      {acc.name} ({acc.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {preview && (
              <div className="rounded-md border border-stone-200 bg-white p-3 text-xs text-stone-700 space-y-1">
                <p className="font-medium text-stone-900">Example: KES 100,000 over 12 months</p>
                <div className="flex justify-between"><span>Premium</span><span>{formatCurrency(preview.premium)}</span></div>
                <div className="flex justify-between"><span>Levy</span><span>{formatCurrency(preview.levy)}</span></div>
                <div className="flex justify-between font-medium"><span>Total insurance</span><span>{formatCurrency(preview.total)}</span></div>
                <div className="flex justify-between text-stone-500">
                  <span>{values.insurance_collection === "FirstInstalment" ? "Added to the first instalment" : "Added to each instalment"}</span>
                  <span>{formatCurrency(preview.perInstalment)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>

    <div className="bg-stone-50/60 p-4 border border-stone-200 rounded-lg space-y-2">
      <h3 className="text-sm font-semibold text-stone-800 border-b pb-2">{number + 1}. Instalment Rounding (Optional)</h3>
      <label className={`flex items-start gap-2 text-sm ${values.interest_method && values.interest_method !== "Flat" ? "text-stone-400" : "text-stone-700 cursor-pointer"}`}>
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4"
          checked={!!values.round_instalments_up}
          disabled={!!values.interest_method && values.interest_method !== "Flat"}
          onChange={(e) => setFieldValue("round_instalments_up", e.target.checked)}
        />
        <span>
          Round instalments up to the whole shilling
          <span className="block text-xs text-stone-500">
            Flat rate only. E.g. 2,826.48 becomes 2,827; the extra goes to principal and the last instalment is smaller.
            Applies to new loans, onboarding, reschedules and top-ups, not to existing schedules.
          </span>
        </span>
      </label>
    </div>
    </>
  );
}
