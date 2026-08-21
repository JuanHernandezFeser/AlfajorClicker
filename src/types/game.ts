export type GeneratorId =
  | "abuela"
  | "mesa"
  | "panaderia"
  | "maquina_dulce_leche"
  | "fabrica_alfajores"
  | "distribuidora"
  | "exportadora"
  | "fabrica_24_7"
  | "alfajor_corp"
  | "colonia_lunar";

export type UpgradeId =
  | "recetas_abuela"
  | "harina_000"
  | "manteca_extra"
  | "chorrito_licor"
  | "dulce_leche_artesanal"
  | "pack_x6"
  | "heladera_industrial"
  | "cadena_frio"
  | "camiones_refrigerados"
  | "puerto_buenos_aires"
  | "robot_arm"
  | "sistema_erp"
  | "monopolio_nacional"
  | "triangulo_matrices"
  | "click_fuerte"
  | "guantes_caucho"
  | "dedos_magnetico"
  | "masa_critica";

export type AchievementId =
  | "primer_alfajor"
  | "fanatico"
  | "obsesivo"
  | "adiccion_oficial"
  | "tres_abuelas"
  | "diez_abuelas"
  | "primera_panaderia"
  | "dulce_monopolio"
  | "exportador"
  | "imperio"
  | "prestigio_1"
  | "prestigio_5"
  | "prestigio_10"
  | "noche_productiva"
  | "sabado_tarde"
  | "domingo_familia"
  | "lunes_manana"
  | "la_medianoche"
  | "lluvia_alfajores"
  | "combo_x10"
  | "sin_vida"
  | "alfajor_master"
  | "coleccionista"
  | "comprador_compulsivo"
  | "clicker_pro"
  | "desbloqueador"
  | "veterano"
  | "luna"
  | "se_corto_la_luz"
  | "cliente_fiado"
  | "rrpp"
  | "feriado"
  | "envio_gratis"
  | "cornalito"
  | "relleno_rallado"
  | "maizena_pura"
  | "chocolate_capas"
  | "sabor_infinito"
  | "memoria_ram";

export type RandomEventId =
  | "corte_luz"
  | "cliente_fiado"
  | "feriado_nacional"
  | "cornalito"
  | "feria_barrial"
  | "rush_hour";

export interface GeneratorDef {
  id: GeneratorId;
  name: string;
  description: string;
  baseCost: number;
  baseCPS: number;
  unlockAt: number;
  icon: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  unlockCondition: UpgradeUnlockCondition;
  effect: UpgradeEffect;
  icon: string;
}

export type UpgradeUnlockCondition =
  | { type: "alfajores_totales"; amount: number }
  | { type: "generador_cantidad"; generatorId: GeneratorId; amount: number }
  | { type: "clicks_totales"; amount: number };

export type UpgradeEffect =
  | { type: "generador_cps"; generatorId: GeneratorId; multiplier: number }
  | { type: "click"; multiplier: number };

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  icon: string;
  condition: AchievementCondition;
}

export type AchievementCondition =
  | { type: "alfajores_totales"; amount: number }
  | { type: "clicks_totales"; amount: number }
  | { type: "generador_cantidad"; generatorId: GeneratorId; amount: number }
  | { type: "prestige_count"; amount: number }
  | { type: "offline_produced"; amount: number };

export interface RandomEventDef {
  id: RandomEventId;
  name: string;
  description: string;
  duration: number;
  weight: number;
  effect: RandomEventEffect;
  icon: string;
}

export type RandomEventEffect =
  | { type: "pause_production" }
  | { type: "cps_multiplier"; multiplier: number }
  | { type: "bonus_alfajores"; amount: number };

export type InsumoCategory = "coberturas" | "rellenos" | "tapas" | "extras";

export type InsumoId = "coberturas" | "rellenos" | "tapas" | "extras";

export type InsumoEffectType =
  | "sell_value"
  | "click_bonus"
  | "cps_bonus"
  | "generator_discount";

export interface InsumoDef {
  id: InsumoId;
  name: string;
  category: InsumoCategory;
  description: string;
  cost: number;
  durationSec: number;
  effect: { type: InsumoEffectType; amountPerStack: number };
  icon: string;
}

export interface ActiveInsumo {
  insumoId: InsumoId;
  expiresAt: number;
  stacks: number;
}

export interface InsumoBonuses {
  sellValuePct: number;
  clickPct: number;
  cpsPct: number;
  generatorDiscountPct: number;
}

export interface OfflineReport {
  produced: number;
  credited: number;
  lost: number;
  secondsElapsed: number;
}

export interface GameState {
  alfajores: number;
  alfajoresTotal: number;
  alfajoresClicksTotal: number;
  lifetimeAlfajores: number;
  clicksTotal: number;
  dinero: number;
  dineroTotalGanado: number;
  storageLevel: number;
  storageCapacity: number;
  generators: Record<GeneratorId, number>;
  upgrades: UpgradeId[];
  achievements: AchievementId[];
  prestigeCount: number;
  prestigeMultiplier: number;
  lastSaveTimestamp: number;
  offlineAlfajoresProduced: number;
  activeEvent: ActiveRandomEvent | null;
  activeInsumos: ActiveInsumo[];
  offlineReport: OfflineReport | null;
}

export interface ActiveRandomEvent {
  id: RandomEventId;
  startedAt: number;
}

export interface PrestigeInfo {
  currentMultiplier: number;
  nextMultiplier: number;
  alfajoresOnReset: number;
  earnedOnReset: number;
  isAvailable: boolean;
}

export interface SaveData {
  alfajores: number;
  alfajoresTotal: number;
  alfajoresClicksTotal: number;
  lifetimeAlfajores: number;
  clicksTotal: number;
  dinero: number;
  dineroTotalGanado: number;
  storageLevel: number;
  storageCapacity: number;
  generators: Record<GeneratorId, number>;
  upgrades: UpgradeId[];
  achievements: AchievementId[];
  prestigeCount: number;
  prestigeMultiplier: number;
  lastSaveTimestamp: number;
  offlineAlfajoresProduced: number;
  activeEvent: ActiveRandomEvent | null;
  activeInsumos: ActiveInsumo[];
}
