// Download the chart of accounts as a CSV. The first five columns match the
// GL bulk upload template, so the file can be uploaded again (e.g. to set up
// another SACCO); Balance is added at the end for reference.
export function downloadGLAccountsCsv(accounts = [], filename = "gl_accounts.csv") {
  const header = ["Name", "Code", "Category", "Is Active", "Is Current Account", "Balance"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const yes = (v) => (v === false ? "No" : "Yes");
  const rows = [...accounts]
    .sort((a, b) => String(a.code || "").localeCompare(String(b.code || ""), undefined, { numeric: true }))
    .map((a) =>
      [a.name, a.code, a.category, yes(a.is_active), yes(a.is_current_account), a.balance ?? ""]
        .map(esc)
        .join(",")
    );
  // BOM so Excel keeps the text as UTF-8.
  const blob = new Blob(["\ufeff" + [header.map(esc).join(","), ...rows].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
