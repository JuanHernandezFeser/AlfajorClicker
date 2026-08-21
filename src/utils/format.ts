export function formatNumber(n: number): string {
  const abs = Math.abs(n);

  if (abs < 1_000) return Math.floor(n).toString();
  if (abs < 1_000_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  if (abs < 1_000_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (abs < 1_000_000_000_000)
    return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
  if (abs < 1_000_000_000_000_000)
    return (n / 1_000_000_000_000).toFixed(1).replace(/\.0$/, "") + "T";
  return n.toExponential(1);
}

export function formatMoney(n: number): string {
  return n < 100 ? `$${n.toFixed(2)}` : `$${formatNumber(n)}`;
}
