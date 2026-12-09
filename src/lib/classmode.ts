import { useApp } from '../store/useApp'

const steppers = () => (useApp.getState().page?.blocks || []).filter(b => b.type === 'formula' && b.data?.stepwise && (b.data.lines?.length ?? 0) > 1).sort((a, b) => a.y - b.y || a.x - b.x)

export function nextStep() {
  const st = useApp.getState()
  const b = steppers().find(b => (st.revealed[b.id] ?? 1) < b.data.lines.length)
  if (b) st.reveal(b.id, (st.revealed[b.id] ?? 1) + 1)
}
export function prevStep() {
  const st = useApp.getState()
  const b = [...steppers()].reverse().find(b => (st.revealed[b.id] ?? 1) > 1)
  if (b) st.reveal(b.id, (st.revealed[b.id] ?? 1) - 1)
}
export async function enterClass() {
  useApp.getState().setClassMode(true)
  try { await document.documentElement.requestFullscreen?.() } catch { /* el navegador puede negar pantalla completa */ }
}
export async function exitClass() {
  useApp.getState().setClassMode(false)
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
}
