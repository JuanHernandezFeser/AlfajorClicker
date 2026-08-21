import type { UpgradeDef } from "../../types/game";
import { GENERATORS } from "../../config/constants";
import { formatNumber } from "../../utils/format";

interface UpgradeCardProps {
  def: UpgradeDef;
  isAffordable: boolean;
  isUnlocked: boolean;
  onBuy: () => void;
}

function unlockHint(def: UpgradeDef): string {
  const cond = def.unlockCondition;
  switch (cond.type) {
    case "alfajores_totales":
      return `Necesitás ${formatNumber(cond.amount)} alfajores totales`;
    case "generador_cantidad": {
      const gen = GENERATORS.find((g) => g.id === cond.generatorId);
      return `Necesitás ${cond.amount} ${gen?.name ?? cond.generatorId}`;
    }
    case "clicks_totales":
      return `Necesitás ${formatNumber(cond.amount)} clicks`;
  }
}

function effectLabel(def: UpgradeDef): string {
  const eff = def.effect;
  switch (eff.type) {
    case "generador_cps": {
      const gen = GENERATORS.find((g) => g.id === eff.generatorId);
      return `x${eff.multiplier} CPS de ${gen?.name ?? eff.generatorId}`;
    }
    case "click":
      return `x${eff.multiplier} click`;
  }
}

export function UpgradeCard({
  def,
  isAffordable,
  isUnlocked,
  onBuy,
}: UpgradeCardProps) {
  if (!isUnlocked) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-100 opacity-50 select-none">
        <span className="text-2xl grayscale">{def.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-400 truncate">{def.name}</p>
          <p className="text-xs text-gray-400">{unlockHint(def)}</p>
        </div>
      </div>
    );
  }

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
      <span className="text-2xl">{def.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-semibold truncate">{def.name}</p>
          <span
            className={`text-xs font-medium whitespace-nowrap ${
              isAffordable ? "text-green-600" : "text-gray-500"
            }`}
          >
            {formatNumber(def.cost)}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{effectLabel(def)}</p>
      </div>
    </button>
  );
}
