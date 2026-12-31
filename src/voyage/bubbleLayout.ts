/** A stationary hit box per letter. The floating artwork never changes its target. */
export function bubbleLayout(count: number, width: number, height: number) {
  if (count < 1 || width <= 0 || height <= 0) return [];
  const columns = Math.min(count, width >= height * 1.32 ? 4 : 3);
  const rows = Math.ceil(count / columns);
  const cell = Math.floor(Math.min(width / columns, height / rows, 120));
  const size = Math.max(1, Math.min(92, cell - 6));
  const strideY = Math.min(height / rows, cell * 1.18);
  const strideX = Math.min(width / columns, cell * 1.5);
  const layout: { x: number; y: number; size: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const middle = row === 1 && rows === 3;
    const n = rows === 3 && count === 7 ? (middle ? 3 : 2) : Math.ceil((count - layout.length) / (rows - row));
    for (let col = 0; col < n; col++) {
      const x = width / 2 + (col - (n - 1) / 2) * strideX;
      const y = height / 2 + (row - (rows - 1) / 2) * strideY;
      layout.push({ x: Math.round(x - size / 2), y: Math.round(y - size / 2), size });
    }
  }
  return layout;
}
