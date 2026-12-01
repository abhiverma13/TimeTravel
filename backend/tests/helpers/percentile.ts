/** The value below which `fraction` of the sorted values fall (nearest rank), e.g. the 95th percentile for 0.95. */
export function percentile(sortedValues: readonly number[], fraction: number): number {
  const index = Math.min(sortedValues.length - 1, Math.ceil(fraction * sortedValues.length) - 1);
  return sortedValues.at(index) ?? Number.NaN;
}
