import { useCallback } from "react";
import { useGameState, useProduction } from "../../context/GameContext";
import { formatMoney, formatNumber } from "../../utils/format";
import {
  getStorageCapacity,
  getStorageUpgradeCost,
} from "../../engine/gameEngine";

const BATCHES = [1, 10, 100, 1_000] as const;

function sellBtnClass(enabled: boolean): string {
  return `flex flex-col items-center py-1.5 rounded-lg transition-colors ${
    enabled
      ? "bg-green-100 hover:bg-green-200 cursor-pointer"
      : "bg-gray-100 cursor-not-allowed"
  }`;
}

function sellLabelClass(enabled: boolean): string {
  return enabled ? "text-green-800" : "text-gray-400";
}

export function SellPanel() {
  const { state, dispatch } = useGameState();
  const { alfajores, dinero, sellPrice } = useProduction();

  const sell = useCallback(
    (amount: number | "all") => {
      dispatch({ type: "SELL_ALFAJORES", payload: { amount } });
    },
    [dispatch]
  );

  const upgradeStorage = useCallback(() => {
    dispatch({ type: "BUY_STORAGE_UPGRADE" });
  }, [dispatch]);

  const storageCost = getStorageUpgradeCost(state.storageLevel);
  const nextCapacity = getStorageCapacity(state.storageLevel + 1);
  const canUpgradeStorage = dinero >= storageCost;

  return (
    <div className="w-full max-w-md mx-auto px-4 flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1.5">
        {BATCHES.map((batch) => {
          const enabled = alfajores >= batch;
          return (
            <button
              key={batch}
              onClick={enabled ? () => sell(batch) : undefined}
              disabled={!enabled}
              className={sellBtnClass(enabled)}
            >
              <span
                className={`text-sm font-semibold ${sellLabelClass(enabled)}`}
              >
                x{formatNumber(batch)}
              </span>
              <span
                className={`text-[10px] ${sellLabelClass(enabled)}`}
              >
                {formatMoney(batch * sellPrice)}
              </span>
            </button>
          );
        })}

        <button
          onClick={alfajores > 0 ? () => sell("all") : undefined}
          disabled={alfajores <= 0}
          className={sellBtnClass(alfajores > 0)}
        >
          <span
            className={`text-sm font-semibold ${sellLabelClass(alfajores > 0)}`}
          >
            Todo
          </span>
          <span
            className={`text-[10px] ${sellLabelClass(alfajores > 0)}`}
          >
            {formatMoney(alfajores * sellPrice)}
          </span>
        </button>
      </div>

      <button
        onClick={canUpgradeStorage ? upgradeStorage : undefined}
        disabled={!canUpgradeStorage}
        className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          canUpgradeStorage
            ? "bg-amber-100 hover:bg-amber-200 cursor-pointer"
            : "bg-gray-100 cursor-not-allowed"
        }`}
      >
        <span className={canUpgradeStorage ? "text-amber-900" : "text-gray-400"}>
          Ampliar depósito a {formatNumber(nextCapacity)}
        </span>
        <span
          className={`font-semibold whitespace-nowrap ${
            canUpgradeStorage ? "text-green-700" : "text-gray-400"
          }`}
        >
          {formatMoney(storageCost)}
        </span>
      </button>
    </div>
  );
}
