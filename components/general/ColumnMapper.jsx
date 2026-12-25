"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { matchMembers } from "@/services/insights";
import { apiErrorMessage } from "@/lib/apiError";
import { readTableFile, suggestMapping, writeCsv } from "@/lib/csv";

// "My file is in a different layout": turns the group's own spreadsheet into
// the platform's template, so nobody retypes data into our columns.
//
// - Fill mode (the template lists members, e.g. deposits or fees): pick
//   which of your columns holds the amount (and any other blank template
//   column), and how to recognise the member (member no, payroll no or
//   name). Members are matched by the API (names in any order, leading
//   zeros, small spelling slips); unsure rows are listed, never guessed.
// - Rename mode (an empty template): pick which of your columns goes into
//   each template column; a missing Member No is filled from names.
// The result is an ordinary CSV handed back to the upload form.

const MEMBER_COL = /^(member\s*(no|number|#)|memberno)$/i;
const NAME_COL = /^member\s*name$/i;
const normNo = (v) => String(v ?? "").trim().replace(/^0+/, "").toLowerCase();
const normName = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const SELECT = "h-8 w-full rounded-md border border-stone-300 bg-white px-2 text-sm";

function identityGuess(headers) {
  const find = (re) => headers.find((h) => re.test(h)) || "";
  return {
    member_no: find(/member\s*(no|number)|^no$|mem.*no/i),
    payroll_number: find(/payroll|employee\s*code|staff\s*no|pf\s*no|personal\s*no/i),
    name: find(/name/i),
  };
}

export default function ColumnMapper({ template, file: chosenFile, onMapped, onClose }) {
  const token = useAxiosAuth();
  // The person's own file. Converting swaps the form's file for the result,
  // so keep the original here instead of following the prop.
  const [file] = useState(chosenFile);
  const [source, setSource] = useState(null);
  const [error, setError] = useState("");
  const [mapping, setMapping] = useState({});
  const [identity, setIdentity] = useState({ member_no: "", payroll_number: "", name: "" });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const memberCol = useMemo(() => (template?.headers || []).find((h) => MEMBER_COL.test(h.trim())), [template]);
  const nameCol = useMemo(() => (template?.headers || []).find((h) => NAME_COL.test(h.trim())), [template]);
  // Templates that already list the members (deposits, fees, repayments) are
  // filled in; they carry a member number or the member's name per row.
  const fillMode = !!(template?.rows?.length && (memberCol || nameCol));
  // In fill mode only the columns the template leaves blank need filling.
  const targets = useMemo(() => {
    if (!template) return [];
    if (!fillMode) return template.headers;
    return template.headers.filter((h, i) => template.rows.every((r) => !String(r[i] ?? "").trim()));
  }, [template, fillMode]);

  useEffect(() => {
    let alive = true;
    setError("");
    readTableFile(file)
      .then((t) => {
        if (!alive) return;
        setSource(t);
        setMapping(suggestMapping(targets, t.headers));
        setIdentity(identityGuess(t.headers));
      })
      .catch((e) => alive && setError(e.message || "Couldn't read your file."));
    return () => { alive = false; };
  }, [file, targets]);

  if (!template) {
    return (
      <Shell onClose={onClose}>
        <p className="text-sm text-stone-600">Download the template above first. The mapper fills it from your file.</p>
      </Shell>
    );
  }
  if (error) return <Shell onClose={onClose}><p className="text-sm text-red-600">{error}</p></Shell>;
  if (!source) return <Shell onClose={onClose}><p className="text-sm text-stone-500">Reading your file...</p></Shell>;

  const col = (name) => source.headers.indexOf(name);
  const cell = (row, name) => (name && col(name) >= 0 ? String(row[col(name)] ?? "").trim() : "");

  const resolveMembers = async (rows) => {
    const ids = rows.map((r) => ({
      member_no: cell(r, identity.member_no),
      payroll_number: cell(r, identity.payroll_number),
      name: cell(r, identity.name),
    }));
    return (await matchMembers(ids, token)).results;
  };

  const build = async () => {
    if (!targets.some((t) => mapping[t])) return toast.error("Pick at least one of your columns.");
    if (fillMode && !identity.member_no && !identity.payroll_number && !identity.name) {
      return toast.error("Say which column identifies the member.");
    }
    setBusy(true);
    try {
      let outRows;
      const problems = [];
      if (fillMode) {
        const matches = await resolveMembers(source.rows);
        const byMember = new Map();
        matches.forEach((m, i) => {
          const label = cell(source.rows[i], identity.name) || cell(source.rows[i], identity.member_no) || cell(source.rows[i], identity.payroll_number);
          if (m.status !== "matched") {
            problems.push({ row: i + 2, label, status: m.status, candidates: m.candidates });
          } else if (byMember.has(m.member.member_no)) {
            problems.push({ row: i + 2, label, status: "duplicate", candidates: [] });
          } else byMember.set(m.member.member_no, source.rows[i]);
        });
        const ki = template.headers.indexOf(memberCol || nameCol);
        const keyOfRow = (tr) => (memberCol ? normNo(tr[ki]) : normName(tr[ki]));
        const keyOfMember = (m) => (memberCol ? normNo(m.member_no) : normName(m.name));
        const inTemplate = new Map();
        template.rows.forEach((tr) => inTemplate.set(keyOfRow(tr), (inTemplate.get(keyOfRow(tr)) || 0) + 1));
        const sources = new Map();
        for (const [no, row] of byMember) {
          const m = matches.find((x) => x.member?.member_no === no).member;
          const key = keyOfMember(m);
          const label = `${m.name} (${m.member_no})`;
          if (!inTemplate.has(key)) problems.push({ row: "-", label, status: "not_in_template", candidates: [] });
          else if (inTemplate.get(key) > 1) problems.push({ row: "-", label, status: "several", candidates: [] });
          else sources.set(key, row);
        }
        let filled = 0;
        outRows = template.rows.map((tr) => {
          const src = sources.get(keyOfRow(tr));
          const row = [...tr];
          if (src) {
            filled += 1;
            template.headers.forEach((h, j) => { if (mapping[h]) row[j] = cell(src, mapping[h]); });
          }
          return row;
        });
        setReport({ mode: "fill", filled, total: template.rows.length, sourceRows: source.rows.length, problems });
      } else {
        let resolved = null;
        if (memberCol && !mapping[memberCol] && (identity.name || identity.payroll_number)) {
          resolved = await resolveMembers(source.rows);
        }
        outRows = source.rows.map((r, i) =>
          template.headers.map((h) => {
            if (mapping[h]) return cell(r, mapping[h]);
            if (h === memberCol && resolved) {
              const m = resolved[i];
              if (m.status === "matched") return m.member.member_no;
              problems.push({ row: i + 2, label: cell(r, identity.name), status: m.status, candidates: m.candidates });
            }
            return "";
          }));
        setReport({ mode: "rename", filled: outRows.length - problems.length, total: outRows.length, problems });
      }
      const name = (file.name || "file").replace(/\.(csv|xlsx|xlsm)$/i, "") + "-mapped.csv";
      onMapped(new File([writeCsv(template.headers, outRows)], name, { type: "text/csv" }));
      toast.success("Your file was converted. Check it, then import.");
    } catch (e) {
      toast.error(apiErrorMessage(e, "Couldn't convert the file."));
    } finally {
      setBusy(false);
    }
  };

  const options = (
    <>
      <option value="">Leave blank</option>
      {source.headers.filter(Boolean).map((h) => <option key={h} value={h}>{h}</option>)}
    </>
  );

  return (
    <Shell onClose={onClose}>
      <p className="text-xs text-stone-500">
        {fillMode
          ? `The template lists ${template.rows.length} members. Say which of your columns to copy into it, and how to recognise each member.`
          : "Say which of your columns goes into each template column."}
        {" "}Your file has {source.rows.length} rows.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Template column ← your column</p>
          {targets.map((t) => (
            <label key={t} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-2 text-sm">
              <span className="truncate text-stone-700">{t}</span>
              <select className={SELECT} value={mapping[t] || ""} onChange={(e) => setMapping((m) => ({ ...m, [t]: e.target.value }))}>
                {options}
              </select>
            </label>
          ))}
        </div>
        {(fillMode || (memberCol && !mapping[memberCol])) && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Recognise members by</p>
            {[["member_no", "Member number"], ["payroll_number", "Payroll number (if any)"], ["name", "Name"]].map(([k, label]) => (
              <label key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-2 text-sm">
                <span className="text-stone-700">{label}</span>
                <select className={SELECT} value={identity[k]} onChange={(e) => setIdentity((s) => ({ ...s, [k]: e.target.value }))}>
                  <option value="">Not in my file</option>
                  {source.headers.filter(Boolean).map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </label>
            ))}
            <p className="text-[11px] text-stone-400">Names match in any order and with small spelling differences. Unsure rows are listed, not guessed.</p>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={build} loading={busy}><Wand2 className="size-4" /> Convert my file</Button>
      </div>
      {report && (
        <div className="rounded-md bg-stone-50 p-3 text-sm">
          <p className="text-stone-700">
            {report.mode === "fill"
              ? `Filled ${report.filled} of ${report.total} template rows from ${report.sourceRows} rows in your file.`
              : `Converted ${report.total} rows.`}
            {report.problems.length ? ` ${report.problems.length} row(s) need a look:` : " Every row matched."}
          </p>
          {report.problems.length > 0 && (
            <ul className="mt-1 max-h-48 space-y-0.5 overflow-auto text-xs text-stone-600">
              {report.problems.map((p) => (
                <li key={`${p.row}-${p.status}`}>
                  {p.row === "-" ? "" : `Row ${p.row}: `}{p.label || "(no name)"} —{" "}
                  {p.status === "duplicate" ? "same member as an earlier row; only the first was used"
                    : p.status === "not_in_template" ? "this member has no row in the template (no account of this type?)"
                    : p.status === "several" ? "this member has several rows in the template; download it for one type only"
                    : p.candidates?.length ? `not sure: ${p.candidates.map((c) => `${c.name} (${c.member_no})`).join(", ")}`
                    : "no matching member"}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Shell>
  );
}

function Shell({ children, onClose }) {
  return (
    <div className="space-y-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Wand2 className="size-4 text-stone-500" />
        <h3 className="text-sm font-semibold text-stone-900">Use my own file layout</h3>
        <button type="button" onClick={onClose} className="ml-auto rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-800" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      {children}
    </div>
  );
}
