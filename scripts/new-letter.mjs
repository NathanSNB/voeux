// Crée une nouvelle lettre : npm run new-letter -- "Camille" [--no-sign] [--slug demo]
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const config = JSON.parse(readFileSync(join(root, 'voeux.config.json'), 'utf8'))

const args = process.argv.slice(2)
const flagValue = (name) => {
  const i = args.indexOf(name)
  return i !== -1 ? args[i + 1] : undefined
}
const to = args.find((a) => !a.startsWith('--') && a !== flagValue('--slug'))
if (!to) {
  console.error('Usage : npm run new-letter -- "Camille" [--no-sign] [--slug demo]')
  process.exit(1)
}

const id = (flagValue('--slug') || randomUUID()).toLowerCase()
const noSign = args.includes('--no-sign')
const dir = join(root, 'letters')
if (!existsSync(dir)) mkdirSync(dir, { recursive: true })

const file = join(dir, `${id}.md`)
if (existsSync(file)) {
  console.error(`La lettre ${file} existe déjà.`)
  process.exit(1)
}

const front = ['---', `to: ${to}`, `from: ${config.from}`]
if (noSign) front.push('requireSignature: false')
front.push('---')

const content = `${front.join('\n')}

# Joyeux Noël, ${to} ! ✨

Écris ta lettre ici en **markdown**.

Tu peux utiliser des titres, des listes, des citations, du gras, de l'italique…

> Une petite citation, ça fait toujours plaisir.

À très vite,

${config.from}
`

writeFileSync(file, content, 'utf8')

const base = (config.siteUrl || 'http://localhost:5173').replace(/\/+$/, '')
console.log(`Lettre créée : letters/${id}.md`)
console.log(`Lien à envoyer : ${base}/${id}`)
