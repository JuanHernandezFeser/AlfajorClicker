import { useEffect, useRef } from "react";
import { useGameState } from "../context/GameContext";
import { checkAchievements } from "../engine/gameEngine";
import { GAME_TICK_MS, RANDOM_EVENTS } from "../config/constants";
import type { GameState } from "./useGameState";
import type { AchievementId } from "../types/game";

const ACHIEVEMENT_CHECK_MS = 1_000;

export function useGameLoop(liveState: GameState) {
  const { dispatch } = useGameState();
  const stateRef = useRef(liveState);
  const dispatchRef = useRef(dispatch);

  useEffect(() => {
    stateRef.current = liveState;
  }, [liveState]);

  useEffect(() => {
    dispatchRef.current = dispatch;
  }, [dispatch]);

  useEffect(() => {
    let lastAchievementCheck = 0;

    const interval = setInterval(() => {
      const now = performance.now();
      const current = stateRef.current;
      const tickDelta = GAME_TICK_MS / 1000;

      if (current.activeEvent) {
        const eventDef = RANDOM_EVENTS.find(
          (e) => e.id === current.activeEvent!.id
        );
        if (eventDef) {
          const elapsed = Date.now() - current.activeEvent.startedAt;
          if (elapsed >= eventDef.duration) {
            dispatchRef.current({ type: "CLEAR_RANDOM_EVENT" });
          }
        }
      }

      let newAchievements: AchievementId[] = [];
      if (now - lastAchievementCheck >= ACHIEVEMENT_CHECK_MS) {
        lastAchievementCheck = now;
        newAchievements = checkAchievements(current).filter(
          (id): id is AchievementId => !current.achievements.includes(id)
        );
      }

      dispatchRef.current({
        type: "APPLY_TICK",
        payload: {
          delta: tickDelta,
          newAchievements,
        },
      });
    }, GAME_TICK_MS);

    return () => clearInterval(interval);
  }, []);
}
