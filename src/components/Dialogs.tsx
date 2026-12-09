import { useEffect, useState } from 'react'
import { useApp } from '../store/useApp'
import { getSync, onSync, SyncInfo, syncNow, setSyncCode, newCode, fmtCode, normCode } from '../lib/sync'
import { parseConfigText } from '../lib/firebase'
import { exportBackup, importBackup } from '../lib/backup'
import { runExport, ExportOpts } from '../lib/export'
import { publishShare, revokeShare, shareUrl } from '../lib/share'

export const useSync = () => { const [i, setI] = useState<SyncInfo>(getSync()); useEffect(() => onSync(setI), []); return i }

const Modal = ({ title, onClose, children }: { title: string; onClose(): void; children: React.ReactNode }) => (
  <div className="modal-bg" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><h2>{title}</h2>{children}
    <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cerrar</button></div></div></div>
)

export function SyncChip({ onClick }: { onClick(): void }) {
  const s = useSync()
  const t: Record<string, string> = { checking: '', noconfig: '💾 Solo en este equipo', nocode: '☁ Vincular equipos', idle: '☁ Sincronizado', syncing: '☁ Sincronizando…', offline: '📴 Sin conexión', error: '⚠ Error de sincronización' }
  if (!t[s.status]) return null
  return <button className="btn" style={{ minHeight: 28, padding: '2px 8px', fontSize: 13 }} onClick={onClick} title={s.msg || ''}>{t[s.status]}{s.pending ? ` (${s.pending})` : ''}</button>
}

export function SettingsDialog({ onClose }: { onClose(): void }) {
  const st = useApp()
  const sync = useSync()
  const [cfg, setCfg] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const KEYS: [string, string][] = [['V / P / H / E / L', 'Seleccionar / lápiz / resaltador / borrador / láser'], ['T / F / G', 'Insertar texto / fórmula / gráfico'], ['Ctrl+Z · Ctrl+Shift+Z', 'Deshacer / rehacer'], ['Supr', 'Eliminar bloque'], ['Ctrl+K', 'Buscar'], ['C', 'Modo clase'], ['Espacio / → / ←', 'Paso siguiente / anterior (modo clase)'], ['Esc', 'Salir de modo clase / deseleccionar'], ['Ctrl + rueda', 'Zoom'], ['Botón medio o derecho', 'Mover la hoja']]
  return (
    <Modal title="⚙️ Ajustes" onClose={onClose}>
      <h3>Autoría</h3>
      <div className="status">Tu nombre se incluye en los apuntes nuevos y, si lo elegís, en el pie del PDF.</div>
      <div className="row"><input type="text" placeholder="Tu nombre (autor/a)" value={st.author} onChange={e => st.setAuthor(e.target.value)} style={{ flex: 1 }} /></div>
      {st.noteId && <div className="row">Autor de este apunte: <input type="text" style={{ flex: 1 }} defaultValue={st.notes.find(n => n.id === st.noteId)?.author || ''} onBlur={e => st.setNoteAuthor(st.noteId!, e.target.value)} placeholder="(usa tu nombre si queda vacío)" /></div>}

      <h3>Sincronización entre equipos</h3>
      {sync.status === 'noconfig' ? <>
        <div className="status">Para usar los mismos apuntes en la compu y la tablet hace falta Firebase (gratis). Pegá acá la configuración de tu app web de Firebase (o completá el archivo <code>firebase-config.json</code> de la carpeta que subís a Cloudflare, así queda para todos los equipos).</div>
        <textarea rows={6} style={{ width: '100%' }} placeholder={'{ "apiKey": "...", "authDomain": "...", "projectId": "...", "appId": "..." }'} value={cfg} onChange={e => setCfg(e.target.value)} />
        <div className="row"><button className="btn primary" onClick={() => { const c = parseConfigText(cfg); if (!c) return setMsg('No pude leer la configuración. Pegá el bloque completo de Firebase.'); localStorage.setItem('firebaseConfig', JSON.stringify(c)); location.reload() }}>Guardar y reiniciar</button></div>
      </> : <>
        <div className="status">Sin cuentas ni contraseñas: un <b>código de sincronización</b>. Creá uno en este equipo y escribilo en el otro (una sola vez). Cualquiera que tenga el código puede ver y editar tus apuntes, así que guardalo como una contraseña.</div>
        {sync.code ? <>
          <div className="row"><b>Tu código:</b><input type="text" readOnly value={fmtCode(sync.code)} style={{ flex: 1, fontFamily: 'monospace' }} onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard?.writeText(fmtCode(sync.code!))}>Copiar</button></div>
          <div className="row"><button className="btn" onClick={syncNow}>Sincronizar ahora</button><button className="btn danger" onClick={() => confirm('¿Desvincular este equipo? Los apuntes siguen en este equipo y en la nube.') && setSyncCode(null)}>Desvincular</button></div>
        </> : <>
          <div className="row"><button className="btn primary" onClick={() => setSyncCode(newCode())}>Crear código nuevo (equipo principal)</button></div>
          <div className="row"><input type="text" placeholder="…o escribí el código que ya tenés" value={code} onChange={e => setCode(e.target.value)} style={{ flex: 1, fontFamily: 'monospace' }} />
            <button className="btn primary" disabled={normCode(code).length < 20} onClick={() => setSyncCode(code)}>Vincular</button></div>
        </>}
        <div className="status">Estado: {sync.status}{sync.pending ? ` · pendientes: ${sync.pending}` : ''}{sync.msg ? ` · ${sync.msg}` : ''}</div>
        {localStorage.getItem('firebaseConfig') && <button className="btn" onClick={() => { localStorage.removeItem('firebaseConfig'); location.reload() }}>Quitar configuración guardada</button>}
      </>}

      <h3>Copia de seguridad (JSON)</h3>
      <div className="row">
        <button className="btn" onClick={exportBackup}>⬇ Descargar copia</button>
        <label className="btn">⬆ Restaurar copia<input type="file" accept="application/json" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { setMsg(await importBackup(f)); await st.reloadFromDb() } catch (x: any) { setMsg(x.message) } }} /></label>
      </div>
      {msg && <div className="status">{msg}</div>}

      <h3>Atajos de teclado</h3>
      <table className="vtable" style={{ width: '100%', textAlign: 'left' }}><tbody>{KEYS.map(([k, d]) => <tr key={k}><td style={{ textAlign: 'left', whiteSpace: 'nowrap' }}><b>{k}</b></td><td style={{ textAlign: 'left' }}>{d}</td></tr>)}</tbody></table>
    </Modal>
  )
}

export function ExportDialog({ kind, onClose }: { kind: 'pdf-page' | 'pdf-note' | 'png'; onClose(): void }) {
  const st = useApp()
  const note = st.notes.find(n => n.id === st.noteId)!
  const unit = st.units.find(u => u.id === note.unitId), subj = st.subjects.find(s => s.id === unit?.subjectId)
  const [o, setO] = useState<ExportOpts>({ format: kind === 'png' ? 'png' : 'pdf', scope: kind === 'pdf-note' ? 'note' : 'page', credit: !!(note.author || st.author), author: note.author || st.author, title: note.title, subtitle: [subj?.name, unit?.name].filter(Boolean).join(' / ') })
  const [busy, setBusy] = useState('')
  const go = async () => { try { setBusy('Preparando…'); await runExport(o, setBusy); onClose() } catch (e: any) { setBusy('Error: ' + e.message) } }
  return (
    <Modal title="⬇ Exportar" onClose={busy && !busy.startsWith('Error') ? () => {} : onClose}>
      <div className="row">Formato: <select value={o.format} onChange={e => setO({ ...o, format: e.target.value as any })}><option value="pdf">PDF</option><option value="png">PNG (imagen)</option></select>
        Contenido: <select value={o.scope} onChange={e => setO({ ...o, scope: e.target.value as any })}><option value="page">Esta página</option><option value="note">Apunte completo ({note.pageIds.length} pág.)</option></select></div>
      <label className="row"><input type="checkbox" checked={o.credit} onChange={e => setO({ ...o, credit: e.target.checked })} disabled={o.format === 'png'} /> Agregar autoría y título al pie del PDF</label>
      {o.credit && o.format === 'pdf' && <>
        <div className="row">Autor/a <input type="text" value={o.author} onChange={e => setO({ ...o, author: e.target.value })} style={{ flex: 1 }} /></div>
        <div className="row">Título <input type="text" value={o.title} onChange={e => setO({ ...o, title: e.target.value })} style={{ flex: 1 }} /></div>
        <div className="row">Materia / unidad <input type="text" value={o.subtitle} onChange={e => setO({ ...o, subtitle: e.target.value })} style={{ flex: 1 }} /></div>
      </>}
      <div className="status">Las exportaciones salen siempre en modo claro. {st.page?.size === 'infinita' ? 'En la pizarra infinita se exporta el área que ocupa el contenido.' : ''}</div>
      <div className="row"><button className="btn primary" disabled={!!busy && !busy.startsWith('Error')} onClick={go}>{busy && !busy.startsWith('Error') ? busy : 'Exportar'}</button>{busy.startsWith('Error') && <span style={{ color: 'var(--danger)' }}>{busy}</span>}</div>
    </Modal>
  )
}

export function ShareDialog({ onClose }: { onClose(): void }) {
  const st = useApp(), sync = useSync()
  const note = st.notes.find(n => n.id === st.noteId)!
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); setErr(''); try { await fn(); await st.reloadFromDb() } catch (e: any) { setErr(e.message) } setBusy(false) }
  const url = note.shareToken ? shareUrl(note.shareToken) : ''
  return (
    <Modal title="🔗 Compartir en solo lectura" onClose={onClose}>
      {sync.status === 'noconfig' && <div className="status">Compartir requiere Firebase configurado (ver Ajustes).</div>}
      {sync.status !== 'noconfig' && !sync.code && <div className="status">Primero vinculá la sincronización en ⚙️ Ajustes (código de sincronización).</div>}
      {sync.code && <>
        <div className="status">Cualquiera que tenga el enlace puede ver (no editar) una copia de este apunte. Si seguís editando, usá «Actualizar» para publicar los cambios.</div>
        <div className="row">
          <button className="btn primary" disabled={busy} onClick={() => act(() => publishShare(note, note.author || st.author))}>{busy ? 'Publicando…' : url ? 'Actualizar copia compartida' : 'Crear enlace'}</button>
          {url && <button className="btn danger" disabled={busy} onClick={() => act(() => revokeShare(note))}>Dejar de compartir</button>}
        </div>
        {url && <div className="row"><input type="text" readOnly value={url} style={{ flex: 1 }} onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard?.writeText(url)}>Copiar</button></div>}
        {err && <div style={{ color: 'var(--danger)' }}>{err}</div>}
      </>}
    </Modal>
  )
}
