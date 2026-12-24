// Export a report on screen to Excel (.xlsx): its headings, tables and total
// lines, in page order, with money as real numbers so Excel can add them up.

const MONEY = /^\(?-?\s*(?:KES|Ksh|KSh)?\s*-?[\d,]+(?:\.\d+)?\)?$/i;

export function toNumber(text) {
  const t = String(text || "").replace(/\u00a0/g, " ").trim();
  if (!t || !MONEY.test(t) || !/\d/.test(t)) return null;
  // Plain whole numbers (GL codes, member numbers) stay text.
  if (!/(KES|Ksh)/i.test(t) && !/[.,]/.test(t)) return null;
  const negative = t.includes("-") || (t.startsWith("(") && t.endsWith(")"));
  const n = Number(t.replace(/[^\d.]/g, ""));
  if (Number.isNaN(n)) return null;
  return negative ? -n : n;
}

function cellValue(el) {
  const text = (el.textContent || "").replace(/\s+/g, " ").trim();
  const n = toNumber(text);
  return n === null ? text : n;
}

// Rows of the report, walking the container in order.
export function reportRows(container) {
  const rows = [];
  const walk = (node) => {
    for (const el of node.children) {
      if (el.closest("[data-export-skip]")) continue;
      const tag = el.tagName;
      if (/^H[1-6]$/.test(tag)) {
        rows.push({ kind: "heading", cells: [el.textContent.trim()] });
      } else if (tag === "TABLE") {
        for (const tr of el.querySelectorAll("tr")) {
          const cells = [];
          for (const c of tr.children) {
            cells.push(cellValue(c));
            for (let i = 1; i < (c.colSpan || 1); i++) cells.push("");
          }
          const isHead = tr.parentElement?.tagName === "THEAD";
          const bold = isHead || /font-(semibold|bold)/.test(tr.className || "");
          rows.push({ kind: isHead ? "head" : "row", bold, cells });
        }
        rows.push({ kind: "blank", cells: [] });
      } else if (el.hasAttribute("data-export-row")) {
        rows.push({ kind: "row", bold: true, cells: [...el.children].map(cellValue) });
      } else if (el.children.length) {
        walk(el);
      }
    }
  };
  walk(container);
  return rows;
}

export async function exportReportToExcel({ container, title, subtitle, saccoName, fileName }) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(title.slice(0, 31));
  if (saccoName) ws.addRow([saccoName]).font = { bold: true, size: 13 };
  ws.addRow([title]).font = { bold: true, size: 12 };
  if (subtitle) ws.addRow([subtitle]);
  ws.addRow([`Exported ${new Date().toLocaleString()}`]).font = { italic: true, color: { argb: "FF78716C" } };
  ws.addRow([]);

  let widest = 1;
  for (const r of reportRows(container)) {
    const row = ws.addRow(r.cells);
    widest = Math.max(widest, r.cells.length);
    if (r.kind === "heading") row.font = { bold: true, size: 12 };
    else if (r.bold) row.font = { bold: true };
    row.eachCell((c) => {
      if (typeof c.value === "number") c.numFmt = "#,##0.00;(#,##0.00)";
    });
  }
  for (let i = 1; i <= widest; i++) {
    const col = ws.getColumn(i);
    let max = 10;
    col.eachCell({ includeEmpty: false }, (c) => {
      const len = typeof c.value === "number" ? 16 : String(c.value ?? "").length;
      if (c.row > 4) max = Math.max(max, Math.min(len + 2, 60));
    });
    col.width = max;
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
