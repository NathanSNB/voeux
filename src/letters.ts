import { config } from './config'

const files = import.meta.glob('/letters/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export type Letter = {
  id: string
  to: string
  from: string
  requireSignature: boolean
  contractTitle: string
  contractText: string
  markdown: string
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { data: {}, body: raw }

  const data: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const sep = line.indexOf(':')
    if (sep === -1) continue
    const key = line.slice(0, sep).trim()
    let value = line.slice(sep + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (key) data[key] = value
  }
  return { data, body: raw.slice(match[0].length) }
}

function toBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback
  return !/^(false|non|no|0)$/i.test(value.trim())
}

const letters: Record<string, Letter> = {}

for (const [path, raw] of Object.entries(files)) {
  const id = path.split('/').pop()!.replace(/\.md$/i, '').toLowerCase()
  const { data, body } = parseFrontmatter(raw)
  letters[id] = {
    id,
    to: data.to || 'toi',
    from: data.from || config.from,
    requireSignature: toBool(data.requireSignature, config.requireSignature),
    contractTitle: data.contractTitle || config.contractTitle,
    contractText: data.contractText || config.contractText,
    markdown: body.trim(),
  }
}

export function getLetter(id: string): Letter | undefined {
  return letters[id]
}
