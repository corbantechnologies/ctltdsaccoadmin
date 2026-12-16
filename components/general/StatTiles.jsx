/**
 * The figures at the top of a page, as one slim line (no cards):
 *   Members 120 · Active 110 · Owing KES 4,000
 * tiles: [{ label, value, hint?, tone?: "default" | "good" | "bad" | "accent", href? }]
 */
import Link from "next/link";

const TONES = {
    default: "text-stone-900",
    good: "text-emerald-700",
    bad: "text-red-600",
    warn: "text-amber-700",
    accent: "text-[var(--accent)]",
};

export default function StatTiles({ tiles = [], className = "" }) {
    const shown = tiles.filter(Boolean);
    if (!shown.length) return null;
    return (
        <dl className={`flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-stone-200 pb-3 text-sm ${className}`}>
            {shown.map((t) => {
                const body = (
                    <>
                        <dt className="text-stone-500">{t.label}</dt>
                        <dd className={`font-semibold tabular-nums ${TONES[t.tone || "default"]}`}>{t.value}</dd>
                        {t.hint && <dd className="text-xs text-stone-400">{t.hint}</dd>}
                    </>
                );
                return t.href ? (
                    <Link key={t.label} href={t.href} className="flex items-baseline gap-1.5 hover:underline">{body}</Link>
                ) : (
                    <div key={t.label} className="flex items-baseline gap-1.5">{body}</div>
                );
            })}
        </dl>
    );
}
