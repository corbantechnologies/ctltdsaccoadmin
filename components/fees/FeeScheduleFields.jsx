"use client";

import { useFormikContext } from "formik";

// One-off or monthly, and the payment limits. Used by the single Add and
// Edit fee type forms; the Bulk Form has the same fields inline.

export const FEE_SCHEDULE_DEFAULTS = { frequency: "one_off", min_amount: "", max_amount: "", strict_limits: false };

export const feeScheduleValues = (feeType) => ({
  frequency: feeType?.frequency || "one_off",
  min_amount: feeType?.min_amount ?? "",
  max_amount: feeType?.max_amount ?? "",
  strict_limits: feeType?.strict_limits ?? false,
});

/** Blank limits go to the API as "no limit". */
export const cleanFeeValues = (values) => ({
  ...values,
  min_amount: values.min_amount === "" || values.min_amount == null ? null : values.min_amount,
  max_amount: values.max_amount === "" || values.max_amount == null ? null : values.max_amount,
});

const INPUT =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200";

export default function FeeScheduleFields() {
  const { values, setFieldValue } = useFormikContext();
  const monthly = values.frequency === "monthly";
  return (
    <div className="space-y-3 rounded-md border border-stone-200 bg-stone-50 p-3">
      <div className="space-y-1">
        <p className="text-sm font-medium text-stone-800">How often is it charged?</p>
        <div className="flex gap-2">
          {[
            ["one_off", "Once", "Membership, shares, share capital"],
            ["monthly", "Every month", "e.g. an operations fee"],
          ].map(([value, label, hint]) => (
            <label key={value}
              className={`flex-1 cursor-pointer rounded-md border px-3 py-2 text-sm ${values.frequency === value ? "border-stone-800 bg-white" : "border-stone-200 bg-white/60"}`}>
              <input type="radio" name="frequency" value={value} checked={values.frequency === value}
                onChange={() => setFieldValue("frequency", value)} className="sr-only" />
              <span className="block font-medium text-stone-900">{label}</span>
              <span className="block text-xs text-stone-500">{hint}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-stone-500">
          {monthly
            ? "The amount above is the monthly charge. Nothing is owed until you charge a month from Fee Types. No messages are sent."
            : "Each member owes the amount above once."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-xs text-stone-600">
          Smallest payment
          <input type="number" min="0" step="0.01" className={INPUT} placeholder="No minimum"
            value={values.min_amount ?? ""} onChange={(e) => setFieldValue("min_amount", e.target.value)} />
        </label>
        <label className="space-y-1 text-xs text-stone-600">
          Largest payment
          <input type="number" min="0" step="0.01" className={INPUT} placeholder="No maximum"
            value={values.max_amount ?? ""} onChange={(e) => setFieldValue("max_amount", e.target.value)} />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm text-stone-700">
        <input type="checkbox" className="mt-0.5 h-4 w-4" checked={!!values.strict_limits}
          onChange={(e) => setFieldValue("strict_limits", e.target.checked)} />
        <span>
          Strict
          <span className="block text-xs text-stone-500">
            On: payments below the smallest, above the largest, or more than the member owes (unless overpaying is
            allowed) are refused. Off: the limits are only a guide.
          </span>
        </span>
      </label>
    </div>
  );
}
