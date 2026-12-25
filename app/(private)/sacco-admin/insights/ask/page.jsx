"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareText, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { InsightHeader } from "@/components/insights/parts";
import { useAskStatus } from "@/hooks/insights/actions";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { askQuestion } from "@/services/insights";
import { apiErrorMessage } from "@/lib/apiError";

const EXAMPLES = [
  "Which members haven't saved since October?",
  "How much was deposited last month?",
  "List loans in arrears with what they owe.",
  "What is our cash position for the next 3 months?",
];

// Answers stay on this page only; nothing is stored. Plain text with line
// breaks is enough for short answers and small tables.
export default function AskPage() {
  const token = useAxiosAuth();
  const { data: status } = useAskStatus();
  const [turns, setTurns] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [turns, busy]);

  const send = async (text) => {
    const q = (text ?? question).trim();
    if (!q || busy) return;
    const history = turns.filter((t) => !t.error).map(({ role, content }) => ({ role, content }));
    setTurns((t) => [...t, { role: "user", content: q }]);
    setQuestion("");
    setBusy(true);
    try {
      const r = await askQuestion(q, history, token);
      setTurns((t) => [...t, { role: "assistant", content: r.answer }]);
    } catch (e) {
      setTurns((t) => [...t, { role: "assistant", content: apiErrorMessage(e, "Couldn't get an answer."), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const off = status && !status.available;
  return (
    <div className="w-full max-w-4xl space-y-5">
      <InsightHeader icon={MessageSquareText} title="Ask the platform">
        Ask about your members, savings, loans and accounts in plain words. Answers come from your records and
        nothing is changed. Check important figures in the reports before acting on them.
      </InsightHeader>
      {off && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Ask the platform is switched off for your group. Your platform provider can switch it on in the
          superuser portal (Settings &gt; Features). Questions and the records used to answer them are sent to
          Anthropic (Claude) to write the answer.
        </p>
      )}
      <div className="space-y-3">
        {turns.length === 0 && !off && (
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" onClick={() => send(e)}
                className="rounded-full border border-stone-300 bg-white px-3 py-1 text-sm text-stone-700 hover:bg-stone-50">{e}</button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={t.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-sm ${
              t.role === "user" ? "bg-stone-900 text-white" : t.error ? "border border-red-200 bg-red-50 text-red-700" : "border border-stone-200 bg-white text-stone-800"}`}>
              {t.content}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-stone-500">Looking through your records...</p>}
        <div ref={end} />
      </div>
      <div className="flex items-end gap-2">
        <Textarea rows={2} placeholder="Type your question" value={question} disabled={off}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <Button onClick={() => send()} loading={busy} disabled={off || !question.trim()} aria-label="Send">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
