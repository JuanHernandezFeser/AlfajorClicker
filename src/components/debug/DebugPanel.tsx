import { useCallback } from "react";
import { useGameState } from "../../context/GameContext";
import { RANDOM_EVENTS, SAVE_KEY, LEGACY_SAVE_KEY } from "../../config/constants";
import { suppressNextSave } from "../../hooks/useSave";

const AMOUNTS = [10, 100, 1_000, 10_000, 100_000] as const;

export function DebugPanel() {
  const { state, dispatch } = useGameState();

  const setAlfajores = useCallback(
    (amount: number) => {
      dispatch({ type: "DEBUG_SET_ALFAJORES", payload: { amount } });
    },
    [dispatch]
  );

  const triggerEvent = useCallback(
    (eventId: (typeof RANDOM_EVENTS)[number]["id"]) => {
      dispatch({
        type: "TRIGGER_RANDOM_EVENT",
        payload: { event: { id: eventId, startedAt: Date.now() } },
      });
    },
    [dispatch]
  );

  const resetAll = useCallback(() => {
    suppressNextSave();
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
    window.location.reload();
  }, []);

  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-gray-900 text-white text-xs rounded-lg p-3 flex flex-col gap-2 w-52 shadow-lg">
      <p className="font-bold text-gray-400 uppercase tracking-wide text-[10px]">
        Debug
      </p>

      <div className="flex flex-wrap gap-1">
        {AMOUNTS.map((n) => (
          <button
            key={n}
            onClick={() => setAlfajores(state.alfajores + n)}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded cursor-pointer"
          >
            +{n >= 1_000 ? `${n / 1_000}K` : n}
          </button>
        ))}
      </div>

      <div className="flex gap-1">
        <button
          onClick={() => setAlfajores(0)}
          className="px-2 py-1 bg-red-800 hover:bg-red-700 rounded cursor-pointer flex-1"
        >
          Reset a 0
        </button>
        <button
          onClick={resetAll}
          className="px-2 py-1 bg-red-950 hover:bg-red-900 rounded cursor-pointer flex-1"
        >
          Borrar save
        </button>
      </div>

      <div className="flex flex-wrap gap-1">
        {RANDOM_EVENTS.map((e) => (
          <button
            key={e.id}
            onClick={() => triggerEvent(e.id)}
            className="px-2 py-1 bg-indigo-800 hover:bg-indigo-700 rounded cursor-pointer"
            title={e.description}
          >
            {e.icon}
          </button>
        ))}
      </div>
    </div>
  );
}
