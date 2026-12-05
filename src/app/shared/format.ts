const formats = new Map<number, Intl.NumberFormat>();
export function numberText(value: number | null | undefined, digits = 0): string {
  if (value == null || !Number.isFinite(value)) return '—';
  if (!formats.has(digits))
    formats.set(digits, new Intl.NumberFormat('en-GB', { maximumFractionDigits: digits }));
  return formats.get(digits)!.format(value);
}
export function signed(value: number | null | undefined, digits = 0): string {
  if (value == null) return '—';
  const rounded = Number(value.toFixed(digits));
  return (rounded > 0 ? '+' : rounded < 0 ? '−' : '') + numberText(Math.abs(rounded), digits);
}
export function percent(value: number | null | undefined, target: number | null | undefined): number | null {
  return value == null || !target ? null : Math.round((100 * value) / target);
}
