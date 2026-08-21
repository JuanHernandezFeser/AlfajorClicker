import { useCallback } from "react";
import { useGameState } from "../../context/GameContext";
import { GENERATORS } from "../../config/constants";
import {
  getEffectiveGeneratorCost,
  getUpgradeMultiplierForGenerator,
  isGeneratorAffordable,
} from "../../engine/gameEngine";
import { GeneratorCard } from "./GeneratorCard";

export function GeneratorList() {
  const { state, dispatch } = useGameState();

  const handleBuy = useCallback(
    (generatorId: (typeof GENERATORS)[number]["id"]) => {
      dispatch({ type: "BUY_GENERATOR", payload: { generatorId } });
    },
    [dispatch]
  );

  let showLocked = false;

  return (
    <div className="flex flex-col gap-2">
      {GENERATORS.map((gen) => {
        const isUnlocked = state.alfajoresTotal >= gen.unlockAt;

        if (!isUnlocked) {
          if (showLocked) return null;
          showLocked = true;
        }

        const owned = state.generators[gen.id];
        const cost = getEffectiveGeneratorCost(state, gen.id);
        const cpsPerUnit =
          gen.baseCPS *
          getUpgradeMultiplierForGenerator(gen.id, state.upgrades);
        const affordable = isGeneratorAffordable(state, gen.id);

        return (
          <GeneratorCard
            key={gen.id}
            def={gen}
            owned={owned}
            cost={cost}
            cpsPerUnit={cpsPerUnit}
            isAffordable={affordable}
            isUnlocked={isUnlocked}
            alfajoresTotal={state.alfajoresTotal}
            onBuy={() => handleBuy(gen.id)}
          />
        );
      })}
    </div>
  );
}
