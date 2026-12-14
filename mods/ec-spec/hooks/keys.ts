// keys.ts: junta os atalhos do mod ao keybindings.json da pessoa, sem tocar no
// que já está lá. Só texto entra e sai: quem lê e grava é o register.tsx.

type Block = { context?: unknown; bindings?: Record<string, unknown> }

export type Merged =
  | { kind: 'invalid' }
  | {
      kind: 'ok'
      /** O arquivo novo, ou nada quando não há o que gravar. */
      text: string | undefined
      added: string[]
      /** Teclas que já fazem outra coisa, e por isso ficaram como estavam. */
      kept: { key: string; has: unknown }[]
    }

const SCHEMA = 'https://www.schemastore.org/claude-code-keybindings.json'
const DOCS = 'https://code.claude.com/docs/en/keybindings'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isBlock = (value: unknown): value is Block =>
  isObject(value) && (value.bindings === undefined || isObject(value.bindings))

/** `current` é o texto do arquivo, ou undefined quando ele não existe. */
export const mergeKeybindings = (current: string | undefined, wanted: Readonly<Record<string, string>>): Merged => {
  let file: unknown

  try {
    file = current === undefined ? { $schema: SCHEMA, $docs: DOCS } : JSON.parse(current)
  } catch {
    return { kind: 'invalid' }
  }
  if (!isObject(file)) {
    return { kind: 'invalid' }
  }
  const blocks = file.bindings ?? []

  if (!Array.isArray(blocks) || !blocks.every(isBlock)) {
    return { kind: 'invalid' }
  }
  const globals = blocks.filter(block => block.context === 'Global')
  const have: Record<string, unknown> = Object.assign({}, ...globals.map(block => block.bindings ?? {}))
  const missing = Object.entries(wanted).filter(([key]) => !(key in have))
  const kept = Object.entries(wanted)
    .filter(([key, action]) => key in have && have[key] !== action)
    .map(([key]) => ({ key, has: have[key] }))
  const added = missing.map(([key]) => key)

  if (missing.length === 0) {
    return { kind: 'ok', text: undefined, added, kept }
  }
  const target = globals[0]
  const next =
    target === undefined
      ? [...blocks, { context: 'Global', bindings: Object.fromEntries(missing) }]
      : blocks.map(block =>
          block === target ? { ...block, bindings: { ...block.bindings, ...Object.fromEntries(missing) } } : block,
        )

  return { kind: 'ok', text: `${JSON.stringify({ ...file, bindings: next }, undefined, 2)}\n`, added, kept }
}
