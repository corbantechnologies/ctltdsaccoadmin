// A short "how it works" strip for upload pages: three numbered steps in
// one line on wide screens, stacked on phones.
export const UPLOAD_STEPS = [
  "Choose the options and download the template. It already lists your members or accounts.",
  "Fill in only the empty columns (usually Amount) and save the file. Excel is fine.",
  "Choose the filled file and import. Recorded something wrong? Reverse it, don't record it twice.",
];

export default function StepsHint({ steps = UPLOAD_STEPS }) {
  return (
    <ol className="grid gap-2 rounded-md bg-stone-50 px-3 py-2 text-xs text-stone-600 md:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-2">
          <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-stone-800 text-[10px] font-semibold text-white">{i + 1}</span>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  );
}

// For templates that start empty (members, types, products, accounts).
export const NEW_ROWS_STEPS = [
  "Download the template. It has the column names, and some have an example row.",
  "Add one row per item, keep the column names as they are, and save. Excel is fine.",
  "Choose the filled file and import. Any row with a problem is listed with the reason.",
];
