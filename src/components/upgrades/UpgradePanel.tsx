import { useCallback } from "react";
import { useGameState, useProduction } from "../../context/GameContext";
import { UPGRADES } from "../../config/constants";
import { getAvailableUpgrades } from "../../engine/gameEngine";
import { UpgradeCard } from "./UpgradeCard";

export function UpgradePanel() {
  const { state, dispatch } = useGameState();
  const { alfajores } = useProduction();

  const available = getAvailableUpgrades(state);

  const handleBuy = useCallback(
    (upgradeId: (typeof UPGRADES)[number]["id"]) => {
      dispatch({ type: "BUY_UPGRADE", payload: { upgradeId } });
    },
    [dispatch]
  );

  const availableIds = new Set(available.map((u) => u.id));

  let showLocked = false;

  return (
    <div className="flex flex-col gap-2">
      {UPGRADES.map((u) => {
        if (state.upgrades.includes(u.id)) return null;

        const isAvailable = availableIds.has(u.id);

        if (!isAvailable) {
          if (showLocked) return null;
          showLocked = true;
        }

        const isAffordable = isAvailable && alfajores >= u.cost;

        return (
          <UpgradeCard
            key={u.id}
            def={u}
            isAffordable={isAffordable}
            isUnlocked={isAvailable}
            onBuy={() => handleBuy(u.id)}
          />
        );
      })}
    </div>
  );
}
