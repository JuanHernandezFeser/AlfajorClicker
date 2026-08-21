import { useState, useCallback, useRef, type MouseEvent } from "react";
import { useGameState } from "../../context/GameContext";
import { getClickMultiplier } from "../../engine/gameEngine";
import { FloatingNumber } from "./FloatingNumber";

let nextId = 0;

export function AlfajorButton() {
  const { state, dispatch } = useGameState();
  const [floats, setFloats] = useState<
    { id: number; amount: number; x: number; y: number }[]
  >([]);
  const [bouncing, setBouncing] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

  const clickMultiplier = getClickMultiplier(state.upgrades);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      dispatch({ type: "CLICK_ALFAJOR", payload: { clickMultiplier } });

      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = nextId++;

      setFloats((prev) => [...prev, { id, amount: clickMultiplier, x, y }]);

      if (!bouncing) {
        setBouncing(true);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setBouncing(false), 150);
      }
    },
    [dispatch, clickMultiplier, bouncing]
  );

  const removeFloat = useCallback((id: number) => {
    setFloats((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <div className="relative flex items-center justify-center w-48 h-48 mx-auto">
      <button
        onClick={handleClick}
        className={`text-8xl select-none cursor-pointer transition-transform ${
          bouncing ? "animate-bounce-click" : ""
        }`}
      >
        🥮
      </button>
      {floats.map((f) => (
        <FloatingNumber
          key={f.id}
          id={f.id}
          amount={f.amount}
          x={f.x}
          y={f.y}
          onDone={removeFloat}
        />
      ))}
    </div>
  );
}
