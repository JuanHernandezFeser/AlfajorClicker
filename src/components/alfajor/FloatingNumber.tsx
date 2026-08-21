import { useEffect, useRef } from "react";

interface FloatingNumberProps {
  id: number;
  amount: number;
  x: number;
  y: number;
  onDone: (id: number) => void;
}

export function FloatingNumber({ id, amount, x, y, onDone }: FloatingNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleEnd = () => onDone(id);
    el.addEventListener("animationend", handleEnd);
    return () => el.removeEventListener("animationend", handleEnd);
  }, [id, onDone]);

  return (
    <span
      ref={ref}
      className="animate-float-up absolute text-lg font-bold text-amber-300 select-none"
      style={{ left: x, top: y }}
    >
      +{amount}
    </span>
  );
}
