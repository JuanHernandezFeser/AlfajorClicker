import { useEffect, useRef } from "react";
import { useGameState } from "../context/GameContext";
import { rollRandomEvent } from "../engine/gameEngine";
import { RANDOM_EVENT_CHECK_MS, MIN_EVENT_GAP_MS } from "../config/constants";
import type { GameState } from "./useGameState";

export function useRandomEvents(liveState: GameState) {
  const { dispatch } = useGameState();
  const stateRef = useRef(liveState);
  const dispatchRef = useRef(dispatch);
  const lastEventTimeRef = useRef(0);

  useEffect(() => {
    stateRef.current = liveState;
  }, [liveState]);

  useEffect(() => {
    dispatchRef.current = dispatch;
  }, [dispatch]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (stateRef.current.activeEvent) return;

      const now = Date.now();
      if (now - lastEventTimeRef.current < MIN_EVENT_GAP_MS) return;

      const event = rollRandomEvent();
      if (event) {
        lastEventTimeRef.current = now;
        dispatchRef.current({
          type: "TRIGGER_RANDOM_EVENT",
          payload: { event },
        });
      }
    }, RANDOM_EVENT_CHECK_MS);

    return () => clearInterval(interval);
  }, []);
}
