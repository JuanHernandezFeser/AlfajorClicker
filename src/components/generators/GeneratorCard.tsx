import type { GeneratorDef } from "../../types/game";
import { formatNumber } from "../../utils/format";

interface GeneratorCardProps {
  def: GeneratorDef;
  owned: number;
  cost: number;
  cpsPerUnit: number;
  isAffordable: boolean;
  isUnlocked: boolean;
  alfajoresTotal: number;
  onBuy: () => void;
}

export function GeneratorCard({
  def,
  owned,
  cost,
  cpsPerUnit,
  isAffordable,
  isUnlocked,
  alfajoresTotal,
  onBuy,
}: GeneratorCardProps) {
  if (!isUnlocked) {
    const remaining = def.unlockAt - alfajoresTotal;
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-100 opacity-50 select-none">
        <span className="text-3xl grayscale">{def.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-400 truncate">{def.name}</p>
          <p className="text-xs text-gray-400">
            Desbloquea con {formatNumber(remaining)} alfajores más
          </p>
        </div>
      </div>
    );
  }

  const totalCPS = cpsPerUnit * owned;

  return (
    <button
      onClick={isAffordable ? onBuy : undefined}
      disabled={!isAffordable}
      className={`flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
        isAffordable
          ? "bg-amber-100 hover:bg-amber-200 cursor-pointer"
          : "bg-gray-100 cursor-not-allowed"
      }`}
    >
      <span className="text-3xl">{def.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-semibold truncate">{def.name}</p>
          <span
            className={`text-xs font-medium whitespace-nowrap ${
              isAffordable ? "text-green-600" : "text-gray-500"
            }`}
          >
            {formatNumber(cost)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500 mt-0.5">
          <span>
            {owned > 0 ? `${owned} comprados · ` : ""}
            {formatNumber(cpsPerUnit)}/s c/u
          </span>
          {owned > 0 && (
            <span className="font-medium text-amber-700">
              {formatNumber(totalCPS)}/s total
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
