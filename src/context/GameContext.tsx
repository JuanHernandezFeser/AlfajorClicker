import {
  createContext,
  useContext,
  useReducer,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { gameReducer, initGameState } from "../hooks/useGameState";
import { useGameLoop } from "../hooks/useGameLoop";
import { useRandomEvents } from "../hooks/useRandomEvents";
import { useSave } from "../hooks/useSave";
import {
  calculateCPS,
  calculateSellPrice,
  getActiveInsumoBonuses,
  getEventRemainingTime,
  readSaveJson,
} from "../engine/gameEngine";
import type { GameState, GameAction } from "../hooks/useGameState";

interface ProductionValue {
  alfajores: number;
  cps: number;
  dinero: number;
  storageCapacity: number;
  sellPrice: number;
  isStorageFull: boolean;
  activeEvent: GameState["activeEvent"];
  eventTimeRemaining: number;
}

interface GameStateValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const ProductionContext = createContext<ProductionValue | null>(null);
const GameStateContext = createContext<GameStateValue | null>(null);

export function useProduction(): ProductionValue {
  const ctx = useContext(ProductionContext);
  if (!ctx) throw new Error("useProduction must be used within ProductionProvider");
  return ctx;
}

export function useGameState(): GameStateValue {
  const ctx = useContext(GameStateContext);
  if (!ctx) throw new Error("useGameState must be used within GameStateProvider");
  return ctx;
}

function ProductionProvider({ children, liveState }: { children: ReactNode; liveState: GameState }) {
  const value = useMemo<ProductionValue>(() => {
    const bonuses = getActiveInsumoBonuses(
      liveState.activeInsumos,
      Date.now()
    );
    const cps = calculateCPS(
      liveState.generators,
      liveState.upgrades,
      liveState.prestigeMultiplier,
      liveState.activeEvent,
      bonuses
    );

    return {
      alfajores: liveState.alfajores,
      cps,
      dinero: liveState.dinero,
      storageCapacity: liveState.storageCapacity,
      sellPrice: calculateSellPrice(liveState),
      isStorageFull: liveState.alfajores >= liveState.storageCapacity,
      activeEvent: liveState.activeEvent,
      eventTimeRemaining: getEventRemainingTime(liveState.activeEvent),
    };
  }, [liveState]);

  return (
    <ProductionContext.Provider value={value}>
      {children}
    </ProductionContext.Provider>
  );
}

function GameStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(
    gameReducer,
    undefined,
    () => initGameState(readSaveJson())
  );

  const prevRef = useRef<{
    generators: GameState["generators"];
    upgrades: GameState["upgrades"];
    achievements: GameState["achievements"];
    prestigeCount: number;
    prestigeMultiplier: number;
    clicksTotal: number;
    alfajoresClicksTotal: number;
    dinero: number;
    storageLevel: number;
    storageCapacity: number;
    activeInsumos: GameState["activeInsumos"];
    value: GameStateValue;
  }>({
    generators: state.generators,
    upgrades: state.upgrades,
    achievements: state.achievements,
    prestigeCount: state.prestigeCount,
    prestigeMultiplier: state.prestigeMultiplier,
    clicksTotal: state.clicksTotal,
    alfajoresClicksTotal: state.alfajoresClicksTotal,
    dinero: state.dinero,
    storageLevel: state.storageLevel,
    storageCapacity: state.storageCapacity,
    activeInsumos: state.activeInsumos,
    value: { state, dispatch },
  });

  const value = useMemo<GameStateValue>(() => {
    const p = prevRef.current;
    const changed =
      p.generators !== state.generators ||
      p.upgrades !== state.upgrades ||
      p.achievements !== state.achievements ||
      p.prestigeCount !== state.prestigeCount ||
      p.prestigeMultiplier !== state.prestigeMultiplier ||
      p.clicksTotal !== state.clicksTotal ||
      p.alfajoresClicksTotal !== state.alfajoresClicksTotal ||
      p.dinero !== state.dinero ||
      p.storageLevel !== state.storageLevel ||
      p.storageCapacity !== state.storageCapacity ||
      p.activeInsumos !== state.activeInsumos;

    if (!changed) return p.value;

    const newValue = { state, dispatch };
    prevRef.current = {
      generators: state.generators,
      upgrades: state.upgrades,
      achievements: state.achievements,
      prestigeCount: state.prestigeCount,
      prestigeMultiplier: state.prestigeMultiplier,
      clicksTotal: state.clicksTotal,
      alfajoresClicksTotal: state.alfajoresClicksTotal,
      dinero: state.dinero,
      storageLevel: state.storageLevel,
      storageCapacity: state.storageCapacity,
      activeInsumos: state.activeInsumos,
      value: newValue,
    };
    return newValue;
  }, [state, dispatch]);

  return (
    <GameStateContext.Provider value={value}>
      <ProductionProvider liveState={state}>
        <GameLoop liveState={state} />
        {children}
      </ProductionProvider>
    </GameStateContext.Provider>
  );
}

function GameLoop({ liveState }: { liveState: GameState }) {
  useGameLoop(liveState);
  useRandomEvents(liveState);
  useSave(liveState);
  return null;
}

export function GameProvider({ children }: { children: ReactNode }) {
  return (
    <GameStateProvider>
      {children}
    </GameStateProvider>
  );
}
