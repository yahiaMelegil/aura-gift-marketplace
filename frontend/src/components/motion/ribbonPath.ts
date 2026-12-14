/** An S-shaped SVG path that swings between the two page margins, from startY to the bottom. */
export function ribbonPath(width: number, height: number, startY: number) {
  const margin = Math.max(18, ((width - 1280) / 2) * 0.45)
  const xs = [width - margin, margin]
  const segments = Math.max(3, Math.round((height - startY) / 780))
  let d = `M ${xs[0].toFixed(1)} ${startY.toFixed(1)}`
  let x = xs[0]
  let y = startY
  for (let i = 1; i <= segments; i++) {
    const nextX = xs[i % 2]
    const nextY = startY + ((height - startY) * i) / segments
    const bend = (nextY - y) * 0.55
    d += ` C ${x.toFixed(1)} ${(y + bend).toFixed(1)}, ${nextX.toFixed(1)} ${(nextY - bend).toFixed(1)}, ${nextX.toFixed(1)} ${nextY.toFixed(1)}`
    x = nextX
    y = nextY
  }
  return d
}
