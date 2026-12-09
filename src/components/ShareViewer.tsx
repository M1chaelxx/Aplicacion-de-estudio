import { useEffect, useState } from 'react'
import { loadShare } from '../lib/share'
import { cacheImage } from './blocks/ImageBlock'
import { useApp } from '../store/useApp'
import PageView from './PageView'
import { Page } from '../types'

export default function ShareViewer({ token }: { token: string }) {
  const [data, setData] = useState<{ title: string; author: string; pages: Page[] } | null>(null)
  const [err, setErr] = useState('')
  const [i, setI] = useState(0)
  const s = useApp()
  useEffect(() => {
    s.setViewer(true)
    loadShare(token).then(d => { d.images.forEach(im => cacheImage(im.id, im.src)); setData(d); if (d.pages[0]) s.externalPage(d.pages[0]) }).catch(e => setErr(e.message))
    // eslint-disable-next-line
  }, [token])
  useEffect(() => { if (data?.pages[i]) s.externalPage(data.pages[i]) /* eslint-disable-next-line */ }, [i])
  if (err) return <div style={{ padding: 30 }}><h2>No se pudo abrir</h2><p>{err}</p></div>
  if (!data || !s.page) return <div style={{ padding: 30 }}>Cargando apunte…</div>
  return (
    <div className="app no-side" style={{ gridTemplateColumns: '1fr' }}>
      <div className="topbar">
        <span className="title">📝 {data.title}</span>{data.author && <span className="status">Autor/a: {data.author}</span>}
        <span className="status">· Vista de solo lectura</span><span className="spacer" />
        {data.pages.map((_, k) => <button key={k} className={'btn' + (k === i ? ' primary' : '')} onClick={() => setI(k)}>{k + 1}</button>)}
        <button className="btn icon" onClick={() => s.setTheme(s.theme === 'dark' ? 'light' : 'dark')}>{s.theme === 'dark' ? '☀️' : '🌙'}</button>
      </div>
      <main className="main"><PageView key={s.page.id} page={s.page} readOnly /></main>
    </div>
  )
}
