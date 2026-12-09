import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '../store/useApp'
import { PAGE_W, Page, Block } from '../types'
import BlockFrame from './BlockFrame'
import InkLayer from './InkLayer'
import TextBlock from './blocks/TextBlock'
import FormulaBlock from './blocks/FormulaBlock'
import GraphBlock from './blocks/GraphBlock'
import PhysicsBlock from './blocks/PhysicsBlock'
import ImageBlock, { saveImageFile } from './blocks/ImageBlock'
import DrawBlock from './blocks/DrawBlock'

export function BlockContent({ b, readOnly, classMode }: { b: Block; readOnly: boolean; classMode: boolean }) {
  switch (b.type) {
    case 'text': return <TextBlock block={b} readOnly={readOnly} />
    case 'formula': return <FormulaBlock block={b} readOnly={readOnly} classMode={classMode} />
    case 'graph': return <GraphBlock block={b} readOnly={readOnly} />
    case 'physics': return <PhysicsBlock block={b} readOnly={readOnly} />
    case 'image': return <ImageBlock block={b} readOnly={readOnly} />
    case 'draw': return <DrawBlock block={b} />
  }
}

export default function PageView({ page, readOnly = false }: { page: Page; readOnly?: boolean }) {
  const zoom = useApp(s => s.zoom)
  const classMode = useApp(s => s.classMode)
  const tool = useApp(s => s.tool)
  const scroller = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [fitted, setFitted] = useState(false)

  // ajustar al ancho la primera vez
  useLayoutEffect(() => {
    if (fitted) return
    const w = scroller.current!.clientWidth - 32
    useApp.getState().setZoom(Math.min(1, w / PAGE_W)); setFitted(true)
  }, [fitted])

  // pegar imágenes
  useEffect(() => {
    if (readOnly) return
    const h = async (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'))
      if (!f || (e.target as HTMLElement)?.isContentEditable) return
      const id = await saveImageFile(f)
      useApp.getState().addBlock({ type: 'image', x: 80, y: scroller.current!.scrollTop / zoom + 60, w: 400, h: 300, data: { imgId: id } })
    }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [zoom, readOnly])

  const onDrop = async (e: React.DragEvent) => {
    const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'))
    if (!f || readOnly) return
    e.preventDefault()
    const r = sheetRef.current!.getBoundingClientRect()
    const id = await saveImageFile(f)
    useApp.getState().addBlock({ type: 'image', x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom, w: 400, h: 300, data: { imgId: id } })
  }

  const bg = 'bg-' + (page.background === 'plain' ? 'none' : page.background)
  return (
    <div className={'workspace' + (readOnly ? ' readonly' : '')} ref={scroller}
      onPointerDown={e => { if (!readOnly && (e.target as HTMLElement).closest('.block') == null && tool === 'select') useApp.getState().select(null) }}>
      <div className="sheet-wrap" style={{ width: PAGE_W * zoom, height: page.height * zoom }}>
        <div id={readOnly ? undefined : 'sheet'} ref={sheetRef} className={'sheet ' + bg} style={{ width: PAGE_W, height: page.height, transform: `scale(${zoom})` }}
          onDragOver={e => e.preventDefault()} onDrop={onDrop}>
          {page.background === 'axes' && <div className="axes-lines" />}
          {page.blocks.map(b => (
            <BlockFrame key={b.id} block={b} readOnly={readOnly} zoom={zoom} free={b.type === 'text' || b.type === 'draw'}
              dragBody={b.type === 'image' || b.type === 'draw'}
              extraButtons={(b.type === 'graph' || b.type === 'physics') ? <button title="Opciones y valores" className={b.data?.open ? 'on' : ''} onClick={() => useApp.getState().updateBlockData(b.id, { open: !b.data?.open }, false)}>⚙</button> : undefined}>
              <BlockContent b={b} readOnly={readOnly} classMode={classMode} />
            </BlockFrame>
          ))}
          <InkLayer page={page} zoom={zoom} readOnly={readOnly} />
        </div>
      </div>
      {!readOnly && <button className="btn grow" onClick={() => useApp.getState().growPage()}>＋ Agregar espacio al final de la hoja</button>}
    </div>
  )
}
