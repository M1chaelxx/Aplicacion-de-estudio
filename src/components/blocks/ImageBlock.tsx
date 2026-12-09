import { useEffect, useRef, useState } from 'react'
import { Block } from '../../types'
import { dbGet } from '../../lib/db'
import { shrinkImage } from '../../lib/images'
import { dbPut } from '../../lib/db'
import { useApp } from '../../store/useApp'
import { uid } from '../../types'

const mem = new Map<string, string>()
export const cacheImage = (id: string, src: string) => mem.set(id, src)

export async function saveImageFile(file: Blob): Promise<string> {
  const src = await shrinkImage(file)
  const id = uid()
  await dbPut('images', { id, src, updatedAt: Date.now() })
  mem.set(id, src)
  return id
}

export default function ImageBlock({ block, readOnly }: { block: Block; readOnly: boolean }) {
  const id: string | undefined = block.data.imgId
  const [src, setSrc] = useState<string | undefined>(id ? mem.get(id) : undefined)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!id) return setSrc(undefined)
    if (mem.has(id)) return setSrc(mem.get(id))
    dbGet<{ src: string }>('images', id).then(r => { if (r) { mem.set(id, r.src); setSrc(r.src) } })
  }, [id])
  const pick = async (f?: File | null) => {
    if (!f) return
    try { const nid = await saveImageFile(f); useApp.getState().updateBlockData(block.id, { imgId: nid }) } catch (e: any) { alert(e.message) }
  }
  if (src) return <img className="img-block" src={src} alt="" draggable={false} />
  return (
    <div className="empty-img" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
      {!readOnly ? <div>
        <button className="btn" onClick={() => file.current?.click()}>🖼 Elegir imagen</button>
        <div style={{ fontSize: 12, marginTop: 6 }}>o arrastrala / pegala (Ctrl+V)</div>
        <input ref={file} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
      </div> : 'Imagen'}
    </div>
  )
}
