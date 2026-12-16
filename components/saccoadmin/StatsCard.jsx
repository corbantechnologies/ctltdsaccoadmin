"use client";

// One figure in a slim line of figures (no card). Put several inside a
// <div className="flex flex-wrap ..."> row, or use components/general/StatTiles.
const StatsCard = ({ title, value }) => {
  return (
    <div className="flex items-baseline gap-1.5 text-sm">
      <span className="text-stone-500">{title}</span>
      <span className="font-semibold tabular-nums text-stone-900">{value}</span>
    </div>
  );
};

export default StatsCard;
