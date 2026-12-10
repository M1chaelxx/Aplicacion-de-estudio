import { capture } from '../lib/gesture'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '../store/useApp'
import { Page, Block, pageW, isInf } from '../types'
import BlockFrame from './BlockFrame'
import InkLayer from './InkLayer'
import TextBlock from './blocks/TextBlock'
import FormulaBlock from './blocks/FormulaBlock'
import GraphBlock from './blocks/GraphBlock'
import PhysicsBlock from './blocks/PhysicsBlock'
import ImageBlock, { saveImageFile } from './blocks/ImageBlock'
import DrawBlock from './blocks/DrawBlock'
import InstrumentBlock from './blocks/InstrumentBlock'
import { applyGesture, makeTouchTracker } from '../lib/gesture'

export const BlockContent = memo(function BlockContent({ b, readOnly, classMode }: { b: Block; readOnly: boolean; classMode: boolean }) {
  switch (b.type) {
    case 'text': return <TextBlock block={b} readOnly={readOnly} />
    case 'formula': return <FormulaBlock block={b} readOnly={readOnly} classMode={classMode} />
    case 'graph': return <GraphBlock block={b} readOnly={readOnly} />
    case 'physics': return <PhysicsBlock block={b} readOnly={readOnly} />
    case 'image': return <ImageBlock block={b} readOnly={readOnly} />
    case 'draw': return <DrawBlock block={b} />
    case 'instrument': return <InstrumentBlock block={b} readOnly={readOnly} />
  }
})

export const extraButtons = (b: Block, readOnly: boolean) => {
  if (readOnly) return undefined
  const gear = (b.type === 'graph' || b.type === 'physics')
  const over = gear || b.type === 'instrument' || b.type === 'image'
  if (!gear && !over) return undefined
  return <>
    {gear && <button title="Opciones y valores" className={b.data?.open ? 'on' : ''} onClick={() => useApp.getState().updateBlockData(b.id, { open: !b.data?.open }, false)}>⚙</button>}
    {over && <button title="Dibujar encima (lápiz)" onClick={() => { const st = useApp.getState(); st.select(null); st.setTool('pen') }}>✏️</button>}
  </>
}

export default function PageView({ page, readOnly = false }: { page: Page; readOnly?: boolean }) {
  const zoomStore = useApp(s => s.zoom)
  const view = useApp(s => s.view)
  const classMode = useApp(s => s.classMode)
  const tool = useApp(s => s.tool)
  const infinite = isInf(page)
  const W = pageW(page)
  const zoom = infinite ? view.z : zoomStore
  const scroller = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [vp, setVp] = useState({ w: 800, h: 600 })
  const tracker = useRef(makeTouchTracker())
  const mousePan = useRef<{ id: number; x: number; y: number } | null>(null)

  // viewport (pizarra infinita) y ajuste al ancho (hoja finita)
  useLayoutEffect(() => {
    const el = scroller.current!
    const measure = () => setVp({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (infinite) return
    // al presentar se ajusta al ancho de la pantalla (puede ampliar); al editar nunca pasa de 100 %
    const fit = (scroller.current!.clientWidth - (classMode ? 24 : 32)) / W
    useApp.getState().setZoom(classMode ? Math.min(2.5, fit) : Math.min(1, fit))
  }, [page.id, W, infinite, classMode])

  // pegar imágenes
  useEffect(() => {
    if (readOnly) return
    const h = async (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'))
      if (!f || (e.target as HTMLElement)?.isContentEditable) return
      const id = await saveImageFile(f)
      const st = useApp.getState()
      const pos = infinite ? { x: (120 - st.view.x) / st.view.z, y: (100 - st.view.y) / st.view.z } : { x: 80, y: scroller.current!.scrollTop / zoom + 60 }
      st.addBlock({ type: 'image', ...pos, w: 400, h: 300, data: { imgId: id } })
    }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [zoom, readOnly, infinite])

  // rueda: pan / zoom en la pizarra infinita; Ctrl+rueda = zoom
  useEffect(() => {
    const el = scroller.current!
    const h = (e: WheelEvent) => {
      if (!infinite && !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) applyGesture({ infinite, rect, scroller: el, dx: 0, dy: 0, ratio: Math.exp(-e.deltaY * 0.0015), cx: e.clientX, cy: e.clientY })
      else applyGesture({ infinite, rect, scroller: el, dx: -e.deltaX, dy: -e.deltaY, ratio: 1, cx: e.clientX, cy: e.clientY })
    }
    el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h)
  }, [infinite])

  const clientToWorld = (cx: number, cy: number) => {
    const r = (infinite ? scroller.current! : sheetRef.current!).getBoundingClientRect()
    return infinite ? { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z } : { x: (cx - r.left) / zoom, y: (cy - r.top) / zoom }
  }
  const onDrop = async (e: React.DragEvent) => {
    const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'))
    if (!f || readOnly) return
    e.preventDefault()
    const id = await saveImageFile(f)
    useApp.getState().addBlock({ type: 'image', ...clientToWorld(e.clientX, e.clientY), w: 400, h: 300, data: { imgId: id } })
  }

  // pan con puntero en la pizarra infinita (herramienta seleccionar)
  const infDown = (e: React.PointerEvent) => {
    const onBlock = (e.target as HTMLElement).closest('.block, .bhandle, .rz')
    if (!onBlock && tool === 'select' && !readOnly) useApp.getState().select(null)
    if (!infinite) return
    const el = scroller.current!
    if (e.pointerType === 'touch') {
      tracker.current.add(e.pointerId, e.clientX, e.clientY)
      if (!onBlock || tracker.current.size() >= 2) capture(el, e.pointerId)
      return
    }
    const middle = e.button === 1 || e.button === 2
    if (middle || (!onBlock && tool === 'select' && e.button === 0)) {
      mousePan.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; capture(el, e.pointerId); e.preventDefault()
    }
  }
  const infMove = (e: React.PointerEvent) => {
    if (!infinite) return
    const el = scroller.current!, rect = el.getBoundingClientRect()
    if (tracker.current.has(e.pointerId)) {
      if (!el.hasPointerCapture(e.pointerId) && tracker.current.size() < 2) { tracker.current.move(e.pointerId, e.clientX, e.clientY); return }
      applyGesture({ infinite, rect, scroller: el, ...tracker.current.move(e.pointerId, e.clientX, e.clientY) }); return
    }
    const m = mousePan.current
    if (m && m.id === e.pointerId) {
      applyGesture({ infinite, rect, scroller: el, dx: e.clientX - m.x, dy: e.clientY - m.y, ratio: 1, cx: e.clientX, cy: e.clientY })
      m.x = e.clientX; m.y = e.clientY
    }
  }
  const infUp = (e: React.PointerEvent) => { tracker.current.remove(e.pointerId); if (mousePan.current?.id === e.pointerId) mousePan.current = null }

  const cam = infinite ? { ox: view.x, oy: view.y, z: view.z, w: vp.w, h: vp.h } : { ox: 0, oy: 0, z: 1, w: W, h: page.height }
  const bgCls = page.background === 'plain' ? '' : ' bg-' + page.background
  const blocks = page.blocks.map(b => (
    <BlockFrame key={b.id} block={b} readOnly={readOnly} zoom={zoom} free={b.type === 'text' || b.type === 'draw'} infinite={infinite}
      dragBody={b.type === 'image' || b.type === 'draw'} extraButtons={extraButtons(b, readOnly)}>
      <BlockContent b={b} readOnly={readOnly} classMode={classMode} />
    </BlockFrame>
  ))

  if (infinite) {
    const bgStyle: React.CSSProperties = page.background === 'plain' ? {} : page.background.startsWith('lines')
      ? { ['--s' as any]: view.z, backgroundPosition: `0 ${view.y}px` }
      : { ['--s' as any]: view.z, backgroundPosition: `${view.x}px ${view.y}px` }
    return (
      <div className={'workspace inf' + bgCls + (readOnly ? ' readonly' : '')} ref={scroller} style={bgStyle}
        onPointerDown={infDown} onPointerMove={infMove} onPointerUp={infUp} onPointerCancel={infUp} onContextMenu={e => e.preventDefault()}
        onDragOver={e => e.preventDefault()} onDrop={onDrop}>
        {page.background === 'axes' && <>
          <div className="axis-h" style={{ top: view.y }} /><div className="axis-v" style={{ left: view.x }} />
        </>}
        <div className="world" ref={sheetRef} id={readOnly ? undefined : 'sheet'} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>{blocks}</div>
        <InkLayer page={page} zoom={1} cam={cam} readOnly={readOnly} infinite />
        {!readOnly && <div className="inf-hint">Pizarra infinita · arrastrá el fondo para moverte · Ctrl + rueda o pellizco para zoom</div>}
      </div>
    )
  }

  const bg = 'bg-' + (page.background === 'plain' ? 'none' : page.background)
  return (
    <div className={'workspace' + (readOnly ? ' readonly' : '')} ref={scroller} onPointerDown={infDown}>
      <div className="sheet-wrap" style={{ width: W * zoom, height: page.height * zoom }}>
        <div id={readOnly ? undefined : 'sheet'} ref={sheetRef} className={'sheet ' + bg} style={{ width: W, height: page.height, transform: `scale(${zoom})`, ['--ax' as any]: Math.round(W / 2 / 28) * 28 + 'px', ['--ay' as any]: Math.round(page.height * 0.45 / 28) * 28 + 'px' }}
          onDragOver={e => e.preventDefault()} onDrop={onDrop}>
          {page.background === 'axes' && <div className="axes-lines" />}
          {blocks}
          <InkLayer page={page} zoom={zoom} cam={cam} readOnly={readOnly} />
        </div>
      </div>
      {!readOnly && (page.size ?? 'continua') === 'continua' && <button className="btn grow" onClick={() => useApp.getState().growPage()}>＋ Agregar espacio al final de la hoja</button>}
      {!readOnly && (page.size ?? 'continua') !== 'continua' && <div style={{ height: 40 }} />}
    </div>
  )
}
