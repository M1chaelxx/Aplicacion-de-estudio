/** Reduce una imagen antes de guardarla: máx 1000 px y menos de ~600 KB. */
export async function shrinkImage(file: Blob, maxDim = 1000, maxBytes = 600_000): Promise<string> {
  const bmp = await createImageBitmap(file)
  let scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
  let q = 0.8
  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale))
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(bmp, 0, 0, c.width, c.height)
    let url = c.toDataURL('image/webp', q)
    if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', q)
    if (url.length * 0.75 < maxBytes) return url
    scale *= 0.8; q = Math.max(0.5, q - 0.08)
  }
  throw new Error('No se pudo reducir la imagen lo suficiente')
}
