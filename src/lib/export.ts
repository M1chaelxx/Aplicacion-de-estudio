import { createRoot } from 'react-dom/client'
import { createElement } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import { Page, isInf, pageW } from '../types'
import StaticSheet from '../components/StaticSheet'
import { useApp } from '../store/useApp'
import { dbGet } from './db'
import { download } from './backup'

export interface ExportOpts { format: 'pdf' | 'png'; scope: 'page' | 'note'; credit: boolean; author: string; title: string; subtitle: string }

/** Convierte una pizarra infinita en una hoja del tamaño de su contenido. */
function normalize(page: Page): Page {
  if (!isInf(page)) return page
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  page.blocks.forEach(b => { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h) })
  page.ink.filter(s => !s.blockId).forEach(s => { for (let i = 0; i < s.pts.length; i += 3) { x0 = Math.min(x0, s.pts[i] - s.w); y0 = Math.min(y0, s.pts[i + 1] - s.w); x1 = Math.max(x1, s.pts[i] + s.w); y1 = Math.max(y1, s.pts[i + 1] + s.w) } })
  if (!isFinite(x0)) { x0 = 0; y0 = 0; x1 = 800; y1 = 600 }
  const m = 40, ox = x0 - m, oy = y0 - m
  return { ...page, size: 'continua', width: Math.ceil(x1 - x0 + 2 * m), height: Math.ceil(y1 - y0 + 2 * m), background: page.background === 'axes' ? 'plain' : page.background,
    blocks: page.blocks.map(b => ({ ...b, x: b.x - ox, y: b.y - oy })),
    ink: page.ink.map(s => s.blockId ? s : { ...s, pts: s.pts.map((v, i) => i % 3 === 0 ? v - ox : i % 3 === 1 ? v - oy : v) }) }
}

export async function renderPage(page: Page, scale = 2): Promise<HTMLCanvasElement> {
  const pg = normalize(page)
  const host = document.createElement('div')
  host.style.cssText = `position:fixed;left:-30000px;top:0;width:${pageW(pg)}px;`
  document.body.appendChild(host)
  const root = createRoot(host)
  root.render(createElement(StaticSheet, { page: pg, scale }))
  await new Promise(r => setTimeout(r, 700))     // deja que KaTeX, gráficos e imágenes terminen
  const el = host.querySelector('[data-export]') as HTMLElement
  const canvas = await html2canvas(el, { scale, backgroundColor: '#ffffff', logging: false, useCORS: true })
  root.unmount(); host.remove()
  return canvas
}

export async function runExport(o: ExportOpts, onProgress?: (m: string) => void) {
  const st = useApp.getState()
  const prevTheme = st.theme
  if (prevTheme === 'dark') st.setTheme('light')          // las exportaciones siempre salen en claro (se imprimen mejor)
  try {
    const note = st.notes.find(n => n.id === st.noteId)!
    const ids = o.scope === 'page' ? [st.pageId!] : note.pageIds
    const pages: Page[] = []
    for (const id of ids) { const p = id === st.pageId ? st.page! : await dbGet<Page>('pages', id); if (p) pages.push(p) }
    const base = (o.title || 'apunte').replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/g, '').trim().replace(/\s+/g, '-')
    const canvases: HTMLCanvasElement[] = []
    for (let i = 0; i < pages.length; i++) { onProgress?.(`Procesando página ${i + 1} de ${pages.length}…`); await new Promise(r => setTimeout(r, 120)); canvases.push(await renderPage(pages[i])) }
    if (o.format === 'png') {
      for (let i = 0; i < canvases.length; i++) await new Promise<void>(res => canvases[i].toBlob(b => { download(b!, `${base}${canvases.length > 1 ? '-p' + (i + 1) : ''}.png`); res() }, 'image/png'))
      return
    }
    let pdf: jsPDF | null = null
    const foot = o.credit ? 34 : 0
    canvases.forEach((c, i) => {
      const w = c.width / 2, h = c.height / 2
      const fmt: [number, number] = [w, h + foot], orient = w > h + foot ? 'landscape' : 'portrait'
      if (!pdf) pdf = new jsPDF({ unit: 'px', format: fmt, orientation: orient, compress: true, hotfixes: ['px_scaling'] })
      else pdf.addPage(fmt, orient)
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h)
      if (o.credit) {
        pdf.setFontSize(11); pdf.setTextColor(110)
        const left = [o.title, o.subtitle].filter(Boolean).join('  -  ')
        pdf.text(left, 20, h + 22)
        const right = [o.author ? 'Autor: ' + o.author : '', `Pag. ${i + 1}/${canvases.length}`].filter(Boolean).join('   ')
        pdf.text(right, w - 20, h + 22, { align: 'right' })
      }
    })
    pdf!.setProperties({ title: o.title, author: o.author })
    pdf!.save(base + '.pdf')
  } finally { if (prevTheme === 'dark') useApp.getState().setTheme('dark') }
}
