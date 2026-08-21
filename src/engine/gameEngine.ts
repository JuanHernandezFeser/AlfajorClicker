import Decimal from "break_infinity.js";
import {
  GENERATORS,
  UPGRADES,
  ACHIEVEMENTS,
  RANDOM_EVENTS,
  INSUMOS,
  GENERATOR_COST_BASE,
  PRESTIGE_THRESHOLD,
  PRESTIGE_FORMULA_ROOT,
  CLICK_BASE,
  OFFLINE_CAP_HOURS,
  SELL_PRICE_BASE,
  STORAGE_BASE_CAPACITY,
  STORAGE_CAPACITY_GROWTH,
  STORAGE_UPGRADE_COST_BASE,
  STORAGE_UPGRADE_COST_GROWTH,
  MAX_GENERATOR_DISCOUNT,
  SAVE_KEY,
  LEGACY_SAVE_KEY,
} from "../config/constants";
import { formatNumber } from "../utils/format";
import type {
  GeneratorId,
  UpgradeId,
  AchievementId,
  UpgradeDef,
  GeneratorDef,
  GameState,
  PrestigeInfo,
  ActiveRandomEvent,
  RandomEventEffect,
  InsumoId,
  InsumoDef,
  ActiveInsumo,
  InsumoBonuses,
  OfflineReport,
} from "../types/game";

export function getGeneratorDef(id: GeneratorId): GeneratorDef {
  const def = GENERATORS.find((g) => g.id === id);
  if (!def) throw new Error(`Unknown generator: ${id}`);
  return def;
}

export function getUpgradeDef(id: UpgradeId): UpgradeDef {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) throw new Error(`Unknown upgrade: ${id}`);
  return def;
}

export function getGeneratorCost(baseCost: number, owned: number): number {
  return Math.floor(baseCost * Math.pow(GENERATOR_COST_BASE, owned));
}

export function getAllGeneratorCosts(
  generators: Record<GeneratorId, number>
): Record<GeneratorId, number> {
  const costs = {} as Record<GeneratorId, number>;
  for (const gen of GENERATORS) {
    costs[gen.id] = getGeneratorCost(gen.baseCost, generators[gen.id]);
  }
  return costs;
}

export function getDiscountedCost(cost: number, discountPct: number): number {
  return Math.max(1, Math.floor(cost * (1 - discountPct)));
}

export function getAllEffectiveGeneratorCosts(
  state: GameState
): Record<GeneratorId, number> {
  const discount = Math.min(
    MAX_GENERATOR_DISCOUNT,
    getActiveInsumoBonuses(state.activeInsumos, Date.now()).generatorDiscountPct
  );
  const costs = {} as Record<GeneratorId, number>;
  for (const gen of GENERATORS) {
    costs[gen.id] = getDiscountedCost(
      getGeneratorCost(gen.baseCost, state.generators[gen.id]),
      discount
    );
  }
  return costs;
}

export function getEffectiveGeneratorCost(
  state: GameState,
  generatorId: GeneratorId
): number {
  const def = getGeneratorDef(generatorId);
  const base = getGeneratorCost(def.baseCost, state.generators[generatorId]);
  const discount = Math.min(
    MAX_GENERATOR_DISCOUNT,
    getActiveInsumoBonuses(state.activeInsumos, Date.now()).generatorDiscountPct
  );
  return getDiscountedCost(base, discount);
}

export function getUpgradeMultiplierForGenerator(
  generatorId: GeneratorId,
  purchasedUpgrades: UpgradeId[]
): number {
  let multiplier = 1;
  for (const upgradeId of purchasedUpgrades) {
    const upgrade = getUpgradeDef(upgradeId);
    if (
      upgrade.effect.type === "generador_cps" &&
      upgrade.effect.generatorId === generatorId
    ) {
      multiplier *= upgrade.effect.multiplier;
    }
  }
  return multiplier;
}

export function getClickMultiplier(purchasedUpgrades: UpgradeId[]): number {
  let multiplier = CLICK_BASE;
  for (const upgradeId of purchasedUpgrades) {
    const upgrade = getUpgradeDef(upgradeId);
    if (upgrade.effect.type === "click") {
      multiplier *= upgrade.effect.multiplier;
    }
  }
  return multiplier;
}

export function calculateCPS(
  generators: Record<GeneratorId, number>,
  purchasedUpgrades: UpgradeId[],
  prestigeMultiplier: number,
  activeEvent: ActiveRandomEvent | null,
  insumoBonuses?: InsumoBonuses
): number {
  let totalCPS = new Decimal(0);

  for (const gen of GENERATORS) {
    const owned = generators[gen.id];
    if (owned === 0) continue;

    const upgradeMult = getUpgradeMultiplierForGenerator(
      gen.id,
      purchasedUpgrades
    );
    const genCPS = new Decimal(gen.baseCPS)
      .mul(upgradeMult)
      .mul(owned);
    totalCPS = totalCPS.plus(genCPS);
  }

  totalCPS = totalCPS.mul(prestigeMultiplier);

  if (insumoBonuses && insumoBonuses.cpsPct > 0) {
    totalCPS = totalCPS.mul(1 + insumoBonuses.cpsPct);
  }

  const eventEffect = getActiveEventEffect(activeEvent);
  if (eventEffect?.type === "cps_multiplier") {
    totalCPS = totalCPS.mul(eventEffect.multiplier);
  }

  return totalCPS.toNumber();
}

export function calculateCPSWithoutEvents(
  generators: Record<GeneratorId, number>,
  purchasedUpgrades: UpgradeId[],
  prestigeMultiplier: number
): number {
  return calculateCPS(generators, purchasedUpgrades, prestigeMultiplier, null);
}

export function isGeneratorVisible(
  generator: GeneratorDef,
  alfajoresTotal: number
): boolean {
  return alfajoresTotal >= generator.unlockAt;
}

export function isGeneratorAffordable(
  state: GameState,
  generatorId: GeneratorId
): boolean {
  return state.dinero >= getEffectiveGeneratorCost(state, generatorId);
}

export function clickAlfajor(
  state: GameState,
  clickMultiplier: number
): { alfajores: number; alfajoresTotal: number; alfajoresClicksTotal: number; clicksTotal: number } {
  const bonuses = getActiveInsumoBonuses(state.activeInsumos, Date.now());
  const earned = clickMultiplier * (1 + bonuses.clickPct);
  const freeSpace = Math.max(0, state.storageCapacity - state.alfajores);
  const credited = Math.min(earned, freeSpace);

  return {
    alfajores: state.alfajores + credited,
    alfajoresTotal: state.alfajoresTotal + earned,
    alfajoresClicksTotal: state.alfajoresClicksTotal + earned,
    clicksTotal: state.clicksTotal + 1,
  };
}

export function buyGenerator(
  state: GameState,
  generatorId: GeneratorId
): { state: Partial<GameState>; success: boolean } {
  const owned = state.generators[generatorId];
  const cost = getEffectiveGeneratorCost(state, generatorId);

  if (state.dinero < cost) {
    return { state: {}, success: false };
  }

  return {
    state: {
      dinero: state.dinero - cost,
      generators: { ...state.generators, [generatorId]: owned + 1 },
    },
    success: true,
  };
}

export function buyUpgrade(
  state: GameState,
  upgradeId: UpgradeId
): { state: Partial<GameState>; success: boolean } {
  const def = getUpgradeDef(upgradeId);

  if (state.upgrades.includes(upgradeId)) {
    return { state: {}, success: false };
  }

  if (!isUpgradeUnlockMet(def, state)) {
    return { state: {}, success: false };
  }

  if (state.dinero < def.cost) {
    return { state: {}, success: false };
  }

  return {
    state: {
      dinero: state.dinero - def.cost,
      upgrades: [...state.upgrades, upgradeId],
    },
    success: true,
  };
}

export function isUpgradeUnlockMet(
  upgrade: UpgradeDef,
  state: GameState
): boolean {
  const cond = upgrade.unlockCondition;
  switch (cond.type) {
    case "alfajores_totales":
      return state.alfajoresTotal >= cond.amount;
    case "generador_cantidad":
      return (state.generators[cond.generatorId] ?? 0) >= cond.amount;
    case "clicks_totales":
      return state.clicksTotal >= cond.amount;
    default:
      return false;
  }
}

export function getAvailableUpgrades(
  state: GameState
): UpgradeDef[] {
  return UPGRADES.filter(
    (u) =>
      !state.upgrades.includes(u.id) && isUpgradeUnlockMet(u, state)
  );
}

export function checkAchievements(
  state: GameState
): AchievementId[] {
  const newAchievements: AchievementId[] = [];

  for (const achievement of ACHIEVEMENTS) {
    if (state.achievements.includes(achievement.id)) continue;

    const cond = achievement.condition;
    let met = false;

    switch (cond.type) {
      case "alfajores_totales":
        met = state.alfajoresTotal >= cond.amount;
        break;
      case "clicks_totales":
        met = state.clicksTotal >= cond.amount;
        break;
      case "generador_cantidad":
        met = (state.generators[cond.generatorId] ?? 0) >= cond.amount;
        break;
      case "prestige_count":
        met = state.prestigeCount >= cond.amount;
        break;
      case "offline_produced":
        met = state.offlineAlfajoresProduced >= cond.amount;
        break;
    }

    if (met) {
      newAchievements.push(achievement.id);
    }
  }

  return newAchievements;
}

export function isAchievementUnlocked(
  achievementId: AchievementId,
  unlockedAchievements: AchievementId[]
): boolean {
  return unlockedAchievements.includes(achievementId);
}

export function calculatePrestige(
  state: GameState
): PrestigeInfo {
  const alfajoresOnReset = state.alfajoresTotal;
  const earnedOnReset = Math.max(
    0,
    Math.floor(
      Math.pow(alfajoresOnReset / PRESTIGE_THRESHOLD, PRESTIGE_FORMULA_ROOT)
    )
  );
  const nextMultiplier = state.prestigeMultiplier + earnedOnReset;
  const isAvailable = alfajoresOnReset >= PRESTIGE_THRESHOLD && earnedOnReset > 0;

  return {
    currentMultiplier: state.prestigeMultiplier,
    nextMultiplier,
    alfajoresOnReset,
    earnedOnReset,
    isAvailable,
  };
}

export function getInsumoDef(id: InsumoId): InsumoDef {
  const def = INSUMOS.find((i) => i.id === id);
  if (!def) throw new Error(`Unknown insumo: ${id}`);
  return def;
}

export function pruneExpiredInsumos(
  activeInsumos: ActiveInsumo[],
  now: number
): ActiveInsumo[] {
  let hasExpired = false;
  for (const entry of activeInsumos) {
    if (entry.expiresAt <= now) {
      hasExpired = true;
      break;
    }
  }
  if (!hasExpired) return activeInsumos;
  return activeInsumos.filter((entry) => entry.expiresAt > now);
}

export function getActiveInsumoBonuses(
  activeInsumos: ActiveInsumo[],
  now: number
): InsumoBonuses {
  const bonuses: InsumoBonuses = {
    sellValuePct: 0,
    clickPct: 0,
    cpsPct: 0,
    generatorDiscountPct: 0,
  };

  for (const entry of activeInsumos) {
    if (entry.expiresAt <= now) continue;
    const def = getInsumoDef(entry.insumoId);
    const amount = def.effect.amountPerStack * entry.stacks;
    switch (def.effect.type) {
      case "sell_value":
        bonuses.sellValuePct += amount;
        break;
      case "click_bonus":
        bonuses.clickPct += amount;
        break;
      case "cps_bonus":
        bonuses.cpsPct += amount;
        break;
      case "generator_discount":
        bonuses.generatorDiscountPct += amount;
        break;
    }
  }

  return bonuses;
}

export function buyInsumo(
  state: GameState,
  insumoId: InsumoId
): { state: Partial<GameState>; success: boolean } {
  const def = getInsumoDef(insumoId);

  if (state.dinero < def.cost) {
    return { state: {}, success: false };
  }

  const now = Date.now();
  const durationMs = def.durationSec * 1000;
  const existing = state.activeInsumos.find((i) => i.insumoId === insumoId);

  let activeInsumos: ActiveInsumo[];
  if (existing) {
    const entry: ActiveInsumo = {
      insumoId,
      expiresAt: Math.max(existing.expiresAt, now) + durationMs,
      stacks: existing.stacks + 1,
    };
    activeInsumos = state.activeInsumos.map((i) =>
      i.insumoId === insumoId ? entry : i
    );
  } else {
    activeInsumos = [
      ...state.activeInsumos,
      { insumoId, expiresAt: now + durationMs, stacks: 1 },
    ];
  }

  return {
    state: {
      dinero: state.dinero - def.cost,
      activeInsumos,
    },
    success: true,
  };
}

export function calculateSellPrice(state: GameState): number {
  const bonuses = getActiveInsumoBonuses(state.activeInsumos, Date.now());
  return SELL_PRICE_BASE * (1 + bonuses.sellValuePct);
}

export function sellAlfajores(
  state: GameState,
  amount: number | "all"
): { state: Partial<GameState>; success: boolean } {
  const requested = amount === "all" ? state.alfajores : amount;
  const qty = Math.min(requested, state.alfajores);
  if (qty <= 0) return { state: {}, success: false };

  const ganancia = qty * calculateSellPrice(state);

  return {
    state: {
      alfajores: state.alfajores - qty,
      dinero: state.dinero + ganancia,
      dineroTotalGanado: state.dineroTotalGanado + ganancia,
    },
    success: true,
  };
}

export function getStorageCapacity(storageLevel: number): number {
  return Math.floor(
    STORAGE_BASE_CAPACITY * Math.pow(STORAGE_CAPACITY_GROWTH, storageLevel)
  );
}

export function getStorageUpgradeCost(storageLevel: number): number {
  return Math.floor(
    STORAGE_UPGRADE_COST_BASE * Math.pow(STORAGE_UPGRADE_COST_GROWTH, storageLevel)
  );
}

export function buyStorageUpgrade(
  state: GameState
): { state: Partial<GameState>; success: boolean } {
  const cost = getStorageUpgradeCost(state.storageLevel);

  if (state.dinero < cost) {
    return { state: {}, success: false };
  }

  const storageLevel = state.storageLevel + 1;

  return {
    state: {
      dinero: state.dinero - cost,
      storageLevel,
      storageCapacity: getStorageCapacity(storageLevel),
    },
    success: true,
  };
}

export function isStorageFull(state: GameState): boolean {
  return state.alfajores >= state.storageCapacity;
}

export function prestigeReset(state: GameState): GameState {
  const info = calculatePrestige(state);
  if (!info.isAvailable) return state;

  return {
    alfajores: 0,
    alfajoresTotal: 0,
    alfajoresClicksTotal: 0,
    lifetimeAlfajores: state.lifetimeAlfajores,
    clicksTotal: 0,
    dinero: 0,
    dineroTotalGanado: state.dineroTotalGanado,
    storageLevel: 0,
    storageCapacity: getStorageCapacity(0),
    generators: {
      abuela: 0,
      mesa: 0,
      panaderia: 0,
      maquina_dulce_leche: 0,
      fabrica_alfajores: 0,
      distribuidora: 0,
      exportadora: 0,
      fabrica_24_7: 0,
      alfajor_corp: 0,
      colonia_lunar: 0,
    },
    upgrades: [],
    achievements: state.achievements,
    prestigeCount: state.prestigeCount + 1,
    prestigeMultiplier: info.nextMultiplier,
    lastSaveTimestamp: Date.now(),
    offlineAlfajoresProduced: 0,
    activeEvent: null,
    activeInsumos: [],
    offlineReport: null,
  };
}

export function calculateOfflineProduction(
  lastSaveTimestamp: number,
  cps: number,
  currentAlfajores: number,
  storageCapacity: number
): OfflineReport {
  const now = Date.now();
  const elapsedMs = now - lastSaveTimestamp;
  const maxMs = OFFLINE_CAP_HOURS * 60 * 60 * 1000;
  const cappedMs = Math.min(elapsedMs, maxMs);
  const secondsElapsed = cappedMs / 1000;

  const produced = Math.floor(cps * secondsElapsed);
  const freeSpace = Math.max(0, storageCapacity - currentAlfajores);
  const credited = Math.min(produced, Math.floor(freeSpace));
  const lost = produced - credited;

  return {
    produced,
    credited,
    lost,
    secondsElapsed,
  };
}

export function formatNumberDecimal(d: Decimal): string {
  return formatNumber(d.toNumber());
}

export function createInitialState(): GameState {
  return {
    alfajores: 0,
    alfajoresTotal: 0,
    alfajoresClicksTotal: 0,
    lifetimeAlfajores: 0,
    clicksTotal: 0,
    dinero: 0,
    dineroTotalGanado: 0,
    storageLevel: 0,
    storageCapacity: getStorageCapacity(0),
    generators: {
      abuela: 0,
      mesa: 0,
      panaderia: 0,
      maquina_dulce_leche: 0,
      fabrica_alfajores: 0,
      distribuidora: 0,
      exportadora: 0,
      fabrica_24_7: 0,
      alfajor_corp: 0,
      colonia_lunar: 0,
    },
    upgrades: [],
    achievements: [],
    prestigeCount: 0,
    prestigeMultiplier: 1,
    lastSaveTimestamp: Date.now(),
    offlineAlfajoresProduced: 0,
    activeEvent: null,
    activeInsumos: [],
    offlineReport: null,
  };
}

export function serializeState(state: GameState): string {
  return JSON.stringify(state);
}

export function deserializeState(json: string): GameState | null {
  try {
    const parsed = JSON.parse(json);
    return {
      ...createInitialState(),
      ...parsed,
    };
  } catch {
    return null;
  }
}

export function getActiveEventEffect(
  activeEvent: ActiveRandomEvent | null
): RandomEventEffect | null {
  if (!activeEvent) return null;

  const eventDef = RANDOM_EVENTS.find((e) => e.id === activeEvent.id);
  if (!eventDef) return null;

  const elapsed = Date.now() - activeEvent.startedAt;
  if (elapsed >= eventDef.duration) return null;

  return eventDef.effect;
}

export function isEventActive(activeEvent: ActiveRandomEvent | null): boolean {
  if (!activeEvent) return false;

  const eventDef = RANDOM_EVENTS.find((e) => e.id === activeEvent.id);
  if (!eventDef) return false;

  const elapsed = Date.now() - activeEvent.startedAt;
  return elapsed < eventDef.duration;
}

export function getEventRemainingTime(
  activeEvent: ActiveRandomEvent | null
): number {
  if (!activeEvent) return 0;

  const eventDef = RANDOM_EVENTS.find((e) => e.id === activeEvent.id);
  if (!eventDef) return 0;

  const elapsed = Date.now() - activeEvent.startedAt;
  return Math.max(0, eventDef.duration - elapsed);
}

export function rollRandomEvent(): ActiveRandomEvent | null {
  const totalWeight = RANDOM_EVENTS.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const event of RANDOM_EVENTS) {
    roll -= event.weight;
    if (roll <= 0) {
      return { id: event.id, startedAt: Date.now() };
    }
  }

  return null;
}

export function applyEventEffect(
  state: GameState,
  effect: RandomEventEffect
): Partial<GameState> {
  switch (effect.type) {
    case "pause_production":
      return {};
    case "bonus_alfajores": {
      if (effect.amount >= 0) {
        const credited = Math.min(
          effect.amount,
          Math.max(0, state.storageCapacity - state.alfajores)
        );
        return {
          alfajores: state.alfajores + credited,
          alfajoresTotal: state.alfajoresTotal + credited,
        };
      }
      return {
        alfajores: Math.max(0, state.alfajores + effect.amount),
      };
    }
    case "cps_multiplier":
      return {};
  }
}

export function getSaveData(state: GameState) {
  return {
    alfajores: state.alfajores,
    alfajoresTotal: state.alfajoresTotal,
    alfajoresClicksTotal: state.alfajoresClicksTotal,
    lifetimeAlfajores: state.lifetimeAlfajores,
    clicksTotal: state.clicksTotal,
    dinero: state.dinero,
    dineroTotalGanado: state.dineroTotalGanado,
    storageLevel: state.storageLevel,
    storageCapacity: state.storageCapacity,
    generators: state.generators,
    upgrades: state.upgrades,
    achievements: state.achievements,
    prestigeCount: state.prestigeCount,
    prestigeMultiplier: state.prestigeMultiplier,
    lastSaveTimestamp: state.lastSaveTimestamp,
    offlineAlfajoresProduced: state.offlineAlfajoresProduced,
    activeEvent: state.activeEvent,
    activeInsumos: state.activeInsumos,
  };
}

export function loadSaveData(data: Record<string, unknown>): Partial<GameState> {
  return {
    alfajores: Number(data.alfajores) || 0,
    alfajoresTotal: Number(data.alfajoresTotal) || 0,
    alfajoresClicksTotal: Number(data.alfajoresClicksTotal) || 0,
    lifetimeAlfajores: Number(data.lifetimeAlfajores) || 0,
    clicksTotal: Number(data.clicksTotal) || 0,
    dinero: Number(data.dinero) || 0,
    dineroTotalGanado: Number(data.dineroTotalGanado) || 0,
    storageLevel: Number(data.storageLevel) || 0,
    storageCapacity: Number(data.storageCapacity) || STORAGE_BASE_CAPACITY,
    generators: data.generators as Record<GeneratorId, number>,
    upgrades: (data.upgrades as UpgradeId[]) || [],
    achievements: (data.achievements as AchievementId[]) || [],
    prestigeCount: Number(data.prestigeCount) || 0,
    prestigeMultiplier: Number(data.prestigeMultiplier) || 1,
    lastSaveTimestamp: Number(data.lastSaveTimestamp) || Date.now(),
    offlineAlfajoresProduced: Number(data.offlineAlfajoresProduced) || 0,
    activeEvent: data.activeEvent as ActiveRandomEvent | null,
    activeInsumos: Array.isArray(data.activeInsumos)
      ? (data.activeInsumos as ActiveInsumo[])
      : [],
  };
}

export function readSaveJson(): string | null {
  try {
    const current = localStorage.getItem(SAVE_KEY);
    if (current !== null) return current;
    // Migración v1 → v2: los campos nuevos los completa loadSaveData/createInitialState
    return localStorage.getItem(LEGACY_SAVE_KEY);
  } catch {
    return null;
  }
}
