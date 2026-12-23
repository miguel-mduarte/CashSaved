// Percorra o arco inteiro mesmo quando uma fatia for menor que a separação.
export function categorySegments(
  items: ReadonlyArray<{ percentage: number }>,
  circumference: number,
  gap: number
) {
  const segments: { length: number; offset: number }[] = [];
  let offset = 0;
  for (const item of items) {
    const arc = (item.percentage / 100) * circumference;
    segments.push({ length: Math.max(arc - gap, 0), offset });
    offset -= arc;
  }
  return segments;
}
