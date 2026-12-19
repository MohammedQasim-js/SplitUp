/**
 * Integer-paise monetary helpers (1 INR = 100 paise)
 * to guarantee deterministic arithmetic without floating-point drift.
 */

export const PAISE_PER_RUPEE = 100;

export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error(`Invalid monetary value: ${rupees}`);
  }
  return Math.round(rupees * PAISE_PER_RUPEE);
}

export function fromPaise(paise: number): number {
  return paise / PAISE_PER_RUPEE;
}

export function clampNonNegative(paise: number): number {
  return paise < 0 ? 0 : Math.round(paise);
}

export function assertIntegerPaise(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
  return Math.round(value);
}

export function formatPaiseINR(
  paise: number,
  options?: { showDecimals?: boolean }
): string {
  const safePaise = Math.round(paise);
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);
  const hasRemainder = absPaise % PAISE_PER_RUPEE !== 0;
  const useDecimals = options?.showDecimals ?? false;
  const rupees = absPaise / PAISE_PER_RUPEE;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: useDecimals && hasRemainder ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0,
  }).format(useDecimals ? rupees : Math.round(rupees));

  return isNegative ? `-₹${formatted}` : `₹${formatted}`;
}
