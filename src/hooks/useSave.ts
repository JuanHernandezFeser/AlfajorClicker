import { useEffect, useRef } from "react";
import { serializeState } from "../engine/gameEngine";
import { AUTO_SAVE_MS, SAVE_KEY } from "../config/constants";
import type { GameState } from "./useGameState";

let suppressSave = false;

export function suppressNextSave() {
  suppressSave = true;
}

export function useSave(liveState: GameState) {
  const stateRef = useRef(liveState);

  useEffect(() => {
    stateRef.current = liveState;
  }, [liveState]);

  useEffect(() => {
    const save = () => {
      if (suppressSave) return;
      try {
        localStorage.setItem(SAVE_KEY, serializeState(stateRef.current));
      } catch {
        // Storage full or unavailable — fail silently
      }
    };

    const interval = setInterval(save, AUTO_SAVE_MS);

    window.addEventListener("beforeunload", save);

    return () => {
      clearInterval(interval);
      window.removeEventListener("beforeunload", save);
    };
  }, []);
}
