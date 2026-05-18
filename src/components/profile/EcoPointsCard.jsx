import React from "react";

const TIERS = [
  { name: "Bronze", threshold: 0, color: "bg-amber-400" },
  { name: "Silver", threshold: 2000, color: "bg-slate-400" },
  { name: "Gold", threshold: 5000, color: "bg-yellow-500" },
];

const getTier = (points) => {
  const next = TIERS.find((tier) => points < tier.threshold);
  const current = next
    ? TIERS[TIERS.indexOf(next) - 1] || TIERS[0]
    : TIERS[TIERS.length - 1];
  const nextTier = next || TIERS[TIERS.length - 1];
  const nextThreshold = nextTier.threshold;
  const progress = next
    ? Math.min(100, Math.max(0, Math.round((points / nextThreshold) * 100)))
    : 100;

  return { current, nextTier, progress };
};

export default function EcoPointsCard({ ecoPoints = 0 }) {
  const { current, nextTier, progress } = getTier(ecoPoints);

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Eco Points</h3>
          <p className="text-sm text-gray-500 mt-1">Your impact score toward a greener future.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-green-100 text-green-700 px-4 py-1 text-sm font-medium">
          <span className="h-2 w-2 rounded-full bg-green-600" />
          {current.name} Tier
        </span>
      </div>

      <div className="mt-8">
        <div className="text-5xl font-bold text-gray-900">{ecoPoints}</div>
        <div className="text-sm text-gray-500 mt-1">points</div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-sm font-medium text-gray-600">
          <span>{current.threshold} pts</span>
          <span>{nextTier.threshold} pts</span>
        </div>
        <div className="mt-2 w-full h-3 bg-gray-200 rounded-full overflow-hidden">
          <div className={`h-full ${current.color}`} style={{ width: `${progress}%` }} />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {progress}% toward {nextTier.name} tier
        </p>
      </div>
    </div>
  );
}
