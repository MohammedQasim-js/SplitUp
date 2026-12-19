export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(abs);
  return rounded < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${Number.isInteger(value) ? value : value.toFixed(decimals)}%`;
}

export function formatDuration(minutes: number): string {
  return `${minutes} min`;
}

export function joinMetadata(items: Array<string | undefined | null | false>): string {
  return items.filter(Boolean).join(' · ');
}
