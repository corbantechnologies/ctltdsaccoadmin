// Small CSV helpers for the column mapper: parse (quotes, commas, new lines
// inside quotes, Excel's BOM) and write. Kept dependency-free.

export function parseCsv(text) {
  const src = String(text || "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const nonEmpty = rows.filter((r) => r.some((v) => String(v).trim() !== ""));
  const [headers = [], ...body] = nonEmpty;
  return { headers: headers.map((h) => String(h).trim()), rows: body };
}

const esc = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function writeCsv(headers, rows) {
  return [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}

// Read the person's own file: CSV directly, Excel (.xlsx/.xlsm) through
// exceljs, first sheet. Old .xls files aren't readable in the browser.
export async function readTableFile(file) {
  const name = (file?.name || "").toLowerCase();
  if (name.endsWith(".xls")) {
    throw new Error("Old .xls files can't be mapped here. Save it as .xlsx or CSV first.");
  }
  if (name.endsWith(".xlsx") || name.endsWith(".xlsm")) {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    const table = [];
    ws.eachRow({ includeEmpty: false }, (r) => {
      const vals = [];
      for (let c = 1; c <= ws.columnCount; c++) {
        let v = r.getCell(c).value;
        if (v && typeof v === "object") {
          if (v instanceof Date) v = v.toISOString().slice(0, 10);
          else if ("result" in v) v = v.result;
          else if ("text" in v) v = v.text;
          else if ("richText" in v) v = v.richText.map((t) => t.text).join("");
        }
        vals.push(v == null ? "" : String(v));
      }
      table.push(vals);
    });
    const nonEmpty = table.filter((r) => r.some((v) => v.trim() !== ""));
    const [headers = [], ...rows] = nonEmpty;
    return { headers: headers.map((h) => h.trim()), rows };
  }
  return parseCsv(await file.text());
}

// How alike two column names are (0..1), with common aliases.
const ALIASES = {
  "member no": ["member number", "memberno", "member_no", "mem no", "member", "no", "membership no", "account no"],
  "payroll number": ["payroll", "payroll no", "employee code", "staff no", "pf no", "personal number", "emp no"],
  amount: ["amount", "deposit", "deposits", "contribution", "contributions", "balance", "total", "paid", "amount paid", "value"],
  "transaction date": ["date", "transaction date", "payment date", "paid on", "date paid", "value date", "deposit date"],
  "last name": ["surname", "last name", "family name"],
  "first name": ["first name", "given name", "firstname"],
  phone: ["phone", "phone no", "phone number", "mobile", "mobile no", "telephone", "tel", "msisdn"],
  email: ["email", "e mail", "email address"],
  "member name": ["name", "names", "full name", "member name", "employee name"],
};
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function headerScore(target, source) {
  const t = norm(target), s = norm(source);
  if (!t || !s) return 0;
  if (t === s) return 1;
  for (const [canon, alts] of Object.entries(ALIASES)) {
    const group = [canon, ...alts];
    if (group.includes(t) && group.includes(s)) return 0.9;
    if (group.some((g) => t.includes(g)) && group.includes(s)) return 0.75;
  }
  const tw = new Set(t.split(" ")), sw = new Set(s.split(" "));
  const common = [...tw].filter((w) => sw.has(w)).length;
  return common ? (0.7 * common) / Math.max(tw.size, sw.size) : 0;
}

export function suggestMapping(targets, sources) {
  const map = {};
  const used = new Set();
  for (const t of targets) {
    let best = null, bestScore = 0.45;
    for (const s of sources) {
      if (used.has(s)) continue;
      const sc = headerScore(t, s);
      if (sc > bestScore) { best = s; bestScore = sc; }
    }
    if (best) { map[t] = best; used.add(best); }
  }
  return map;
}

// Text that starts like a formula (= + - @, tab or return) would run when the
// file is opened in Excel. Member names end up in downloads, so such text gets
// a leading apostrophe. Plain numbers (-500, +254700000000) stay as they are.
export function safeCell(value) {
  if (typeof value !== "string" || !/^[=+\-@\t\r]/.test(value)) return value;
  if (/^[+-]\d[\d,]*(\.\d+)?$/.test(value.trim())) return value;
  return "'" + value;
}
