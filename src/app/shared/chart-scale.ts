export function tickStep(span: number, desired = 4): number {
  const rough = Math.max(span, 0.00001) / desired;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const ratio = rough / unit;
  return (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10) * unit;
}
export function chartScale(min: number, max: number, step: number) {
  const low = Math.floor(min / step) * step;
  const high = Math.max(low + step, Math.ceil(max / step) * step);
  const position = (value: number) => (100 * (high - value)) / (high - low);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => {
    const value = Number((high - i * step).toPrecision(10));
    return { value, y: position(value) };
  });
  return { low, high, ticks, position };
}
