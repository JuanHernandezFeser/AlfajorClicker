import type {
  GameState,
  GeneratorId,
  UpgradeId,
  InsumoId,
  AchievementId,
  ActiveRandomEvent,
  RandomEventEffect,
} from "../types/game";
import {
  createInitialState,
  calculateCPS,
  calculateOfflineProduction,
  loadSaveData,
  clickAlfajor,
  buyGenerator,
  buyUpgrade,
  buyInsumo,
  buyStorageUpgrade,
  sellAlfajores,
  getActiveInsumoBonuses,
  pruneExpiredInsumos,
  prestigeReset,
} from "../engine/gameEngine";

export type { GameState } from "../types/game";

export type GameAction =
  | { type: "CLICK_ALFAJOR"; payload: { clickMultiplier: number } }
  | { type: "BUY_GENERATOR"; payload: { generatorId: GeneratorId } }
  | { type: "BUY_UPGRADE"; payload: { upgradeId: UpgradeId } }
  | { type: "SELL_ALFAJORES"; payload: { amount: number | "all" } }
  | { type: "BUY_INSUMO"; payload: { insumoId: InsumoId } }
  | { type: "BUY_STORAGE_UPGRADE" }
  | { type: "PRESTIGE_RESET" }
  | {
      type: "APPLY_TICK";
      payload: {
        delta: number;
        newAchievements: AchievementId[];
      };
    }
  | { type: "APPLY_OFFLINE"; payload: { produced: number; credited: number } }
  | { type: "TRIGGER_RANDOM_EVENT"; payload: { event: ActiveRandomEvent } }
  | { type: "CLEAR_RANDOM_EVENT" }
  | { type: "APPLY_EVENT_EFFECT"; payload: { effect: RandomEventEffect } }
  | { type: "DISMISS_OFFLINE_REPORT" }
  | { type: "DEBUG_SET_ALFAJORES"; payload: { amount: number } }
  | { type: "DEBUG_SET_DINERO"; payload: { amount: number } };

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "CLICK_ALFAJOR": {
      const result = clickAlfajor(state, action.payload.clickMultiplier);
      return {
        ...state,
        ...result,
      };
    }

    case "BUY_GENERATOR": {
      const result = buyGenerator(state, action.payload.generatorId);
      if (!result.success) return state;
      return {
        ...state,
        ...result.state,
      };
    }

    case "BUY_UPGRADE": {
      const result = buyUpgrade(state, action.payload.upgradeId);
      if (!result.success) return state;
      return {
        ...state,
        ...result.state,
      };
    }

    case "SELL_ALFAJORES": {
      const result = sellAlfajores(state, action.payload.amount);
      if (!result.success) return state;
      return {
        ...state,
        ...result.state,
      };
    }

    case "BUY_INSUMO": {
      const result = buyInsumo(state, action.payload.insumoId);
      if (!result.success) return state;
      return {
        ...state,
        ...result.state,
      };
    }

    case "BUY_STORAGE_UPGRADE": {
      const result = buyStorageUpgrade(state);
      if (!result.success) return state;
      return {
        ...state,
        ...result.state,
      };
    }

    case "PRESTIGE_RESET": {
      return prestigeReset(state);
    }

    case "APPLY_TICK": {
      const now = Date.now();
      const bonuses = getActiveInsumoBonuses(state.activeInsumos, now);
      const cps = calculateCPS(
        state.generators,
        state.upgrades,
        state.prestigeMultiplier,
        state.activeEvent,
        bonuses
      );

      const earned = cps * action.payload.delta;
      const freeSpace = Math.max(0, state.storageCapacity - state.alfajores);
      const credited = Math.min(earned, freeSpace);

      const activeInsumos = pruneExpiredInsumos(state.activeInsumos, now);

      return {
        ...state,
        alfajores: state.alfajores + credited,
        alfajoresTotal: state.alfajoresTotal + earned,
        lifetimeAlfajores: state.lifetimeAlfajores + earned,
        activeInsumos,
        lastSaveTimestamp: now,
        achievements:
          action.payload.newAchievements.length > 0
            ? [...state.achievements, ...action.payload.newAchievements]
            : state.achievements,
      };
    }

    case "APPLY_OFFLINE": {
      const { produced, credited } = action.payload;
      return {
        ...state,
        alfajores: Math.min(
          state.storageCapacity,
          state.alfajores + credited
        ),
        alfajoresTotal: state.alfajoresTotal + produced,
        lifetimeAlfajores: state.lifetimeAlfajores + produced,
        offlineAlfajoresProduced: credited,
      };
    }

    case "TRIGGER_RANDOM_EVENT": {
      return {
        ...state,
        activeEvent: action.payload.event,
      };
    }

    case "CLEAR_RANDOM_EVENT": {
      return {
        ...state,
        activeEvent: null,
      };
    }

    case "APPLY_EVENT_EFFECT": {
      const effect = action.payload.effect;
      if (effect.type === "bonus_alfajores") {
        const amount = effect.amount;
        if (amount >= 0) {
          // Regalo de alfajores: entra solo hasta donde hay espacio
          const credited = Math.min(
            amount,
            Math.max(0, state.storageCapacity - state.alfajores)
          );
          return {
            ...state,
            alfajores: state.alfajores + credited,
            alfajoresTotal: state.alfajoresTotal + credited,
          };
        }
        // Robo (cliente fiado): afecta solo el stock, no el histórico
        return {
          ...state,
          alfajores: Math.max(0, state.alfajores + amount),
        };
      }
      return state;
    }

    case "DISMISS_OFFLINE_REPORT": {
      return { ...state, offlineReport: null };
    }

    case "DEBUG_SET_ALFAJORES": {
      const amount = action.payload.amount;
      return {
        ...state,
        alfajores: amount,
        alfajoresTotal: amount,
        lifetimeAlfajores: amount,
      };
    }

    case "DEBUG_SET_DINERO": {
      return { ...state, dinero: action.payload.amount };
    }

    default:
      return state;
  }
}

export function initGameState(savedJson: string | null): GameState {
  if (!savedJson) return createInitialState();

  try {
    const parsed = JSON.parse(savedJson);
    const loaded: GameState = {
      ...createInitialState(),
      ...loadSaveData(parsed),
    };

    const cps = calculateCPS(
      loaded.generators,
      loaded.upgrades,
      loaded.prestigeMultiplier,
      null
    );

    const report = calculateOfflineProduction(
      loaded.lastSaveTimestamp,
      cps,
      loaded.alfajores,
      loaded.storageCapacity
    );

    const now = Date.now();

    if (report.produced > 0) {
      return {
        ...loaded,
        alfajores: loaded.alfajores + report.credited,
        alfajoresTotal: loaded.alfajoresTotal + report.produced,
        lifetimeAlfajores: loaded.lifetimeAlfajores + report.produced,
        offlineAlfajoresProduced: report.credited,
        offlineReport: report,
        lastSaveTimestamp: now,
      };
    }

    return { ...loaded, lastSaveTimestamp: now };
  } catch {
    return createInitialState();
  }
}
