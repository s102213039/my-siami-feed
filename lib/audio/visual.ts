export function waveformYs(samples: ArrayLike<number>, height: number): number[] {
  const span = height / 2;
  return Array.from(samples, (sample) => (sample / 128) * span);
}

export function spectrumBars(bins: ArrayLike<number>, count: number): number[] {
  const bars = Math.max(1, Math.floor(count));
  const width = Math.max(1, Math.floor(bins.length / bars));
  return Array.from({ length: bars }, (_, bar) => {
    let peak = 0;
    const start = bar * width;
    for (let index = start; index < start + width && index < bins.length; index += 1) {
      peak = Math.max(peak, bins[index] ?? 0);
    }
    return peak / 255;
  });
}
