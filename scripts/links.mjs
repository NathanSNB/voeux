// Liste les lettres et leurs liens : npm run links
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const config = JSON.parse(readFileSync(join(root, 'voeux.config.json'), 'utf8'))
const dir = join(root, 'letters')
const base = (config.siteUrl || 'http://localhost:5173').replace(/\/+$/, '')

if (!existsSync(dir)) {
  console.log('Aucune lettre. Crée-en une avec : npm run new-letter -- "Camille"')
  process.exit(0)
}

const rows = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => {
    const raw = readFileSync(join(dir, f), 'utf8')
    const to = raw.match(/^to:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, '').trim() || '?'
    const id = f.replace(/\.md$/, '')
    return { to, url: `${base}/${id}` }
  })

if (rows.length === 0) {
  console.log('Aucune lettre pour le moment.')
} else {
  const w = Math.max(...rows.map((r) => r.to.length))
  for (const r of rows) console.log(`${r.to.padEnd(w)}  ${r.url}`)
}
