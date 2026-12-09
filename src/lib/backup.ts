import { dbAll, dbPut, Col } from './db'

const COLS: Col[] = ['subjects', 'units', 'notes', 'pages', 'images']

export async function exportBackup() {
  const data: any = { app: 'apuntes-mate-fisica', version: 1, date: new Date().toISOString() }
  for (const c of COLS) data[c] = (await dbAll<any>(c)).filter(r => !r.deleted)
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  download(blob, `apuntes-copia-${new Date().toISOString().slice(0, 10)}.json`)
}

export async function importBackup(file: File): Promise<string> {
  const data = JSON.parse(await file.text())
  if (data.app !== 'apuntes-mate-fisica') throw new Error('El archivo no es una copia de seguridad de esta app.')
  let n = 0
  for (const c of COLS) {
    const local = new Map((await dbAll<any>(c)).map(r => [r.id, r]))
    for (const r of data[c] || []) {
      const l = local.get(r.id)
      if (!l || l.updatedAt < r.updatedAt) { await dbPut(c, r); n++ }
    }
  }
  return `Se importaron ${n} elementos.`
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
