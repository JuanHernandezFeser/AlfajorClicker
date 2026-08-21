import { useProduction } from "../../context/GameContext";
import { formatMoney, formatNumber } from "../../utils/format";

export function StatsBar() {
  const { alfajores, cps, dinero, storageCapacity, sellPrice, isStorageFull } =
    useProduction();

  const fillPct =
    storageCapacity > 0
      ? Math.min(100, (alfajores / storageCapacity) * 100)
      : 0;

  return (
    <div className="text-center py-6 w-full max-w-md mx-auto px-4">
      <p
        className={`text-4xl font-extrabold tabular-nums ${
          isStorageFull ? "text-red-600" : "text-amber-700"
        }`}
      >
        {formatNumber(alfajores)} / {formatNumber(storageCapacity)}
      </p>
      <p className="text-sm text-amber-500 mt-0.5">alfajores en el depósito</p>

      <div className="mt-2 h-2 w-full bg-amber-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-150 ${
            isStorageFull ? "bg-red-500" : "bg-amber-500"
          }`}
          style={{ width: `${fillPct}%` }}
        />
      </div>

      {isStorageFull && (
        <p className="text-xs font-bold text-red-600 mt-1.5 uppercase tracking-wide animate-pulse">
          Almacén lleno — vendé para seguir produciendo
        </p>
      )}

      <p className="text-sm text-amber-500 mt-2">
        {formatNumber(cps)} alfajores/segundo
      </p>

      <div className="flex items-baseline justify-center gap-3 mt-3">
        <p className="text-2xl font-bold text-green-700 tabular-nums">
          {formatMoney(dinero)}
        </p>
        <p className="text-xs text-gray-500">
          venta: {formatMoney(sellPrice)} por alfajor
        </p>
      </div>
    </div>
  );
}
