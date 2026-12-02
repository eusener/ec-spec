import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type {
  Activity,
  Artifact,
  Change,
  Doc,
  Palette,
  Project,
  Review,
  Tab,
  Task,
  View,
} from '../types'
import { NEON_PALETTE, NEON_THEME, currentGeneration, loadTheme, lookOf } from './omarchy-theme.js'

type Engine = EngineInterface

const PLUGIN = 'spec'
const PANE = 'spec'
const TITLE = 'claude-spec'
const REFRESH_MS = 8000
// A change the session touched this recently counts as running.
const RUNNING_MS = 5 * 60 * 1000
const MAX_TASK_ROWS = 40
const MAX_OPEN_QUESTIONS = 4
const BAR = 10
// The Markdown element draws 100000 characters at most: past this, cut and no quick edit.
const MAX_DOC_CHARS = 90000
// A Helix pane left open longer than this is no longer watched.
const HELIX_MAX_MS = 12 * 60 * 60 * 1000
const HELIX_POLL_MS = 1500

// The palette, the Omarchy theme's colors (neon without one), shared with
// claude-ide. Raw colors: the terminal draws them as written. Each drawing
// seats them from the `theme` atom.
let CYAN = NEON_PALETTE.cyan
let PINK = NEON_PALETTE.pink
let GREEN = NEON_PALETTE.green
let YELLOW = NEON_PALETTE.yellow
let ORANGE = NEON_PALETTE.orange
let PURPLE = NEON_PALETTE.purple
let RED = NEON_PALETTE.red
let MUTED = NEON_PALETTE.muted
let INK = NEON_PALETTE.ink

const usePalette = (palette: Palette): Palette => {
  ;({ cyan: CYAN, pink: PINK, green: GREEN, yellow: YELLOW, orange: ORANGE } = palette)
  ;({ purple: PURPLE, red: RED, muted: MUTED, ink: INK } = palette)
  return palette
}

/** Seats the palette of the theme in use; a change of it redraws the reader. */
const seatPalette = async ($: Engine): Promise<Palette> =>
  usePalette((await read($, theme)).palette)

// Nerd Font glyphs, written as escapes so no editor mangles them.
const ICON = {
  logo: '',
  changes: '',
  detail: '',
  deps: '',
  check: '',
  open: '',
  dot: '',
  warn: '',
  spin: '',
  play: '',
  refresh: '',
  archive: '',
  review: '',
  intent: '',
  plus: '',
  link: '',
  lock: '',
  folder: '',
  bolt: '',
  cross: '',
  valid: '',
  file: '\uf15c',
  edit: '\uf044',
  back: '\uf060',
  sync: '\uf021',
} as const

const EMPTY_VIEW: View = {
  tab: 'changes',
  selected: '',
  armed: '',
  busy: '',
  file: '',
  editing: false,
  editBase: '',
  editConflict: false,
  draft: '',
  reconcile: {},
}
const EMPTY_DOC: Doc = { change: '', file: '', text: '', hash: '' }
const EMPTY_PROJECT: Project = { isProject: false, root: '', changes: [], archived: [], error: '' }
const EMPTY_ACTIVITY: Activity = { change: '', what: '', at: 0 }

// Change a tag when its value's fields change: a reload keeps what was stored.
const view = atom({ plugin: 'spec', key: 'view' } as const, EMPTY_VIEW, { shape: 'view-2' })
const project = atom({ plugin: 'spec', key: 'project' } as const, EMPTY_PROJECT, {
  shape: 'project-2',
})
const doc = atom({ plugin: 'spec', key: 'doc' } as const, EMPTY_DOC, { shape: 'doc-1' })
const activity = atom({ plugin: 'spec', key: 'activity' } as const, EMPTY_ACTIVITY, {
  shape: 'activity-1',
})
const theme = atom({ plugin: 'spec', key: 'theme' } as const, NEON_THEME, {
  shape: 'theme-1',
})

// How often the Omarchy theme is looked at: one tiny file, so a switch shows fast.
const THEME_MS = 2000

/**
 * Follows the Omarchy theme: on a new generation, reads its colors, repaints
 * the desktop look and redraws what reads the palette. `isForced` repaints
 * even when the generation is the one stored (a new session's first look).
 */
const followTheme = async ($: Engine, isForced = false) => {
  const generation = await currentGeneration($)
  const stored = await read($, theme)
  if (!isForced && generation === stored.generation) {
    return
  }
  const next = await loadTheme($, generation)
  await update($, theme, () => next)
  try {
    await $.theme.set(lookOf(next))
  } catch (error) {
    $.ui.log(`${PLUGIN}: ${String(error)}`, { to: 'debug' })
  }
}

let isRefreshing = false
let isRefreshAgain = false
let versionRead: Promise<string> | undefined

// ── Keys ────────────────────────────────────────────────────────────────────
// A mod has no key of its own from the prompt: each alt chord borrows an
// engine action that only acts inside one of the engine's own dialogs (usage
// settings, /plugin, the model picker), bound in ~/.claude/keybindings.json.
// None of them is one claude-ide borrows, so both panes can be open at once.
// `hotkey` is the bare key that presses the same button once the pane holds
// the keyboard.
type Key = { chord: string; action?: string; hotkey?: string; label: string }

export const KEYS = {
  changes: { chord: '5', action: 'settings:periodDay', hotkey: '5', label: 'changes' },
  detail: { chord: '6', action: 'settings:periodWeek', hotkey: '6', label: 'detalhe' },
  deps: { chord: '7', action: 'settings:sortByTokens', hotkey: '7', label: 'deps' },
  // No chord of its own: the tab button, `a` once focused, or the Detail rows.
  files: { chord: '', hotkey: 'a', label: 'arquivos' },
  up: { chord: 'i', action: 'settings:search', hotkey: 'i', label: 'sobe' },
  down: { chord: 'k', action: 'settings:retry', hotkey: 'k', label: 'desce' },
  apply: { chord: 'x', action: 'plugin:install', hotkey: 'x', label: 'executar' },
  review: { chord: 'v', action: 'plugin:favorite', hotkey: 'v', label: 'revisar' },
  archive: { chord: 'z', action: 'plugin:toggle', hotkey: 'z', label: 'arquivar' },
  refresh: { chord: 'q', action: 'modelPicker:thisSessionOnly', hotkey: 'q', label: 'atualiza' },
  create: { chord: '8', action: 'modelPicker:decreaseEffort', hotkey: 'n', label: 'nova' },
  focus: { chord: '9', action: 'modelPicker:increaseEffort', label: 'foco' },
} as const satisfies Record<string, Key>

// ── Skill extension ─────────────────────────────────────────────────────────

const PROPOSE_EXTENSION = `

---

## Extensão do mod spec: INTENT.md e revisão elephant-goldfish

Este fluxo foi estendido. Além dos passos acima:

A. **INTENT.md primeiro.** Logo depois do passo 4 (\`openspec new change\`) e antes de criar qualquer artefato, escreva \`<changeRoot>/INTENT.md\` seguindo a skill \`spec:intent\`: pedido original literal do usuário, problema, objetivo, fora de escopo, critérios de sucesso, premissas e \`depends_on\` (outras changes ativas que precisam vir antes). Releia o INTENT.md antes de cada artefato: proposal, specs, design e tasks existem para servir a ele.

B. **Revisão elephant-goldfish antes do status final.** Quando todos os artefatos do conjunto exigido estiverem prontos (fim do passo 6), rode a skill \`spec:review\` nesta change: agentes goldfish sem contexto questionam a proposta, você responde como elephant, corrige os artefatos e grava \`REVIEW.md\`. Só então mostre o status final (passo 7), dizendo quantas perguntas ficaram abertas.

INTENT.md e REVIEW.md são arquivos de planejamento: escrevê-los respeita a fronteira de planejamento desta skill.
`

const APPLY_EXTENSION = `

---

## Extensão do mod spec

Antes de implementar, leia \`<changeRoot>/INTENT.md\` (se existir) e mantenha a implementação dentro do objetivo e do "fora de escopo" dele. Se \`<changeRoot>/REVIEW.md\` tiver itens abertos (\`- [ ]\`) marcados como bloqueante, mostre-os ao usuário e pergunte se quer resolvê-los com a skill \`spec:review\` antes de seguir. Se o \`depends_on\` do INTENT.md citar changes ainda ativas e incompletas, avise o usuário antes de começar.
`

const UPDATE_EXTENSION = `

---

## Extensão do mod spec

Mantenha \`INTENT.md\` coerente com os artefatos: se a revisão mudar objetivo, escopo ou dependências, atualize o INTENT.md (preservando o "Pedido original") e acrescente o motivo numa rodada nova do \`REVIEW.md\`, no formato da skill \`spec:review\`.
`

const ARCHIVE_EXTENSION = `

---

## Extensão do mod spec

\`INTENT.md\` e \`REVIEW.md\` fazem parte da change: deixe que vão junto para o arquivo, não os apague. Se o \`REVIEW.md\` tiver itens abertos (\`- [ ]\`), avise o usuário antes de arquivar.
`

// ── Helpers ─────────────────────────────────────────────────────────────────

const readVersion = ($: Engine): Promise<string> =>
  (versionRead ??= (async () => {
    try {
      const manifest: unknown = JSON.parse(
        await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`),
      )
      const stated = (manifest as { version?: unknown }).version

      return typeof stated === 'string' ? stated : ''
    } catch {
      return ''
    }
  })())

const basename = (path: string): string => path.split('/').filter(Boolean).pop() ?? path
const firstLine = (text: string): string => text.trim().split('\n')[0] ?? ''
const stripDate = (name: string): string => name.replace(/^\d{4}-\d{2}-\d{2}-/, '')

type Ran = { exitCode: number; stdout: string; stderr: string }

const run = async ($: Engine, argv: readonly string[], cwd: string, timeoutMs = 20000): Promise<Ran> => {
  try {
    const { exitCode, stdout, stderr } = await $.process.run(argv, { cwd, timeoutMs })

    return { exitCode, stdout, stderr }
  } catch (error) {
    return { exitCode: -1, stdout: '', stderr: String(error) }
  }
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const readText = async ($: Engine, path: string): Promise<string | undefined> => {
  try {
    return (await $.fs.exists(path)) ? await $.fs.read(path) : undefined
  } catch {
    return undefined
  }
}

const frontmatter = (text: string): string => /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? ''

/** The names `depends_on` lists, inline (`[a, b]`) or as a YAML list. */
export const parseDependsOn = (text: string): string[] => {
  const head = frontmatter(text)
  const clean = (name: string) => name.trim().replace(/^["']|["']$/g, '').trim()
  const inline = /^depends_on:[ \t]*\[(.*)\][ \t]*$/m.exec(head)

  if (inline !== null) {
    return (inline[1] ?? '').split(',').map(clean).filter(Boolean)
  }
  const block = /^depends_on:[ \t]*\r?\n((?:[ \t]*-[ \t]*.+(?:\r?\n|$))*)/m.exec(head)

  if (block !== null) {
    return (block[1] ?? '')
      .split('\n')
      .map(line => clean(line.replace(/^\s*-\s*/, '')))
      .filter(Boolean)
  }
  const single = /^depends_on:[ \t]*([^\s[].*)$/m.exec(head)

  return single === null ? [] : [clean(single[1] ?? '')].filter(Boolean)
}

/** The objective line of INTENT.md, or its title. */
export const parseIntent = (text: string): string => {
  const objective = /^##\s+Objetivo\s*\r?\n+([\s\S]*?)(?:\r?\n##\s|$)/m.exec(text)?.[1]
  const line = (objective ?? '')
    .split('\n')
    .map(part => part.trim())
    .find(part => part !== '' && !part.startsWith('<'))

  if (line !== undefined) {
    return line
  }

  return /^#\s+(?:Intent:\s*)?(.+)$/m.exec(text)?.[1]?.trim() ?? ''
}

export const parseReview = (text: string | undefined): Review => {
  if (text === undefined) {
    return { exists: false, open: 0, answered: 0, openQuestions: [] }
  }
  let open = 0
  let answered = 0
  const openQuestions: string[] = []

  for (const line of text.split('\n')) {
    const box = /^- \[( |x|X)\]\s+(.*)$/.exec(line)

    if (box === null) {
      continue
    }
    if (box[1] === ' ') {
      open++
      openQuestions.push((box[2] ?? '').replaceAll('**', '').trim())
    } else {
      answered++
    }
  }

  return { exists: true, open, answered, openQuestions: openQuestions.slice(0, MAX_OPEN_QUESTIONS) }
}

export const parseTasks = (text: string | undefined): Task[] => {
  if (text === undefined) {
    return []
  }
  const tasks: Task[] = []

  for (const line of text.split('\n')) {
    const heading = /^##\s+(.+)$/.exec(line)
    const box = /^\s*- \[( |x|X)\]\s+(.+)$/.exec(line)

    if (heading !== null) {
      tasks.push({ text: (heading[1] ?? '').trim(), isHeading: true, isDone: false })
    } else if (box !== null) {
      tasks.push({ text: (box[2] ?? '').trim(), isHeading: false, isDone: box[1] !== ' ' })
    }
  }

  return tasks
}

/** Active changes in an order that keeps each after what it depends on. */
export const buildOrder = (changes: readonly Change[]): { order: string[]; cycle: string[] } => {
  const names = new Set(changes.map(change => change.name))
  const waiting = new Map(
    changes.map(change => [change.name, change.dependsOn.filter(dep => names.has(dep) && dep !== change.name)]),
  )
  const order: string[] = []

  while (waiting.size > 0) {
    const free = [...waiting].filter(([, deps]) => deps.every(dep => order.includes(dep))).map(([name]) => name)

    if (free.length === 0) {
      return { order, cycle: [...waiting.keys()] }
    }
    for (const name of free) {
      order.push(name)
      waiting.delete(name)
    }
  }

  return { order, cycle: [] }
}

// ── Planning files ──────────────────────────────────────────────────────────

type Entry = { name: string; kind: string; isLink?: boolean }

const CAPABILITY = /^[a-z0-9][a-z0-9._-]*$/
const isPlainFile = (entries: readonly Entry[], name: string): boolean =>
  entries.some(entry => entry.name === name && entry.kind === 'file' && entry.isLink !== true)
const isPlainDir = (entry: Entry): boolean => entry.kind === 'dir' && entry.isLink !== true

/**
 * The planning files a change holds, relative to its folder, in the flow's
 * order. Links and capabilities with odd names are left out, so nothing the
 * pane writes can lead outside the change.
 */
export const planningFiles = (
  root: readonly Entry[],
  specs: readonly Entry[],
  capabilities: Readonly<Record<string, readonly Entry[]>>,
): string[] => {
  const has = (name: string) => (isPlainFile(root, name) ? [name] : [])
  const hasSpecs = root.some(entry => entry.name === 'specs' && isPlainDir(entry))
  const specFiles = !hasSpecs
    ? []
    : specs
        .filter(entry => isPlainDir(entry) && CAPABILITY.test(entry.name))
        .map(entry => entry.name)
        .sort()
        .filter(name => isPlainFile(capabilities[name] ?? [], 'spec.md'))
        .map(name => `specs/${name}/spec.md`)

  return [
    ...has('INTENT.md'),
    ...has('proposal.md'),
    ...specFiles,
    ...has('design.md'),
    ...has('tasks.md'),
    ...has('REVIEW.md'),
  ]
}

/** The absolute path of a planning file of the change, or nothing for any other. */
export const resolveFile = (change: Pick<Change, 'root' | 'files'>, file: string): string | undefined =>
  file !== '' && change.files.includes(file) ? `${change.root}/${file}` : undefined

/** djb2 over the text: cheap, and enough to tell a file changed. */
export const hashText = (text: string): string => {
  let hash = 5381

  for (let at = 0; at < text.length; at++) {
    hash = ((hash << 5) + hash + text.charCodeAt(at)) | 0
  }

  return (hash >>> 0).toString(16)
}

/** The text an edit field holds: lines joined by `\n` alone. */
export const forField = (text: string): string => text.replace(/\r\n?/g, '\n')

/**
 * What saving `typed` over `original` writes: CRLF when every break of the
 * original was one, and the final break kept when the original had it.
 */
export const toSave = (original: string, typed: string): string => {
  let text = forField(typed)

  if (original.endsWith('\n') && !text.endsWith('\n')) {
    text += '\n'
  }
  const breaks = original.match(/\r?\n/g) ?? []
  const isCrlf = breaks.length > 0 && breaks.every(one => one === '\r\n')

  return isCrlf ? text.replace(/\n/g, '\r\n') : text
}

/** How the Files tab names a file: a spec by its capability. */
export const fileLabel = (file: string): string => {
  const capability = /^specs\/(.+)\/spec\.md$/.exec(file)?.[1]

  return capability === undefined ? file : `spec · ${capability}`
}

const listOr = async ($: Engine, path: string): Promise<Entry[]> => {
  try {
    return (await $.fs.list(path)) ?? []
  } catch {
    return []
  }
}

const listPlanningFiles = async ($: Engine, root: string): Promise<string[]> => {
  const top = await listOr($, root)
  const hasSpecs = top.some(entry => entry.name === 'specs' && isPlainDir(entry))
  const specs = hasSpecs ? await listOr($, `${root}/specs`) : []
  const capabilities = Object.fromEntries(
    await Promise.all(
      specs
        .filter(entry => isPlainDir(entry) && CAPABILITY.test(entry.name))
        .map(async entry => [entry.name, await listOr($, `${root}/specs/${entry.name}`)] as const),
    ),
  )

  return planningFiles(top, specs, capabilities)
}

type Listed = { name?: string; completedTasks?: number; totalTasks?: number; lastModified?: string; status?: string }
type Status = {
  changeName?: string
  schemaName?: string
  changeRoot?: string
  isPlanningComplete?: boolean
  artifacts?: { id?: string; status?: string; requires?: string[] }[]
  artifactPaths?: Record<string, { existingOutputPaths?: string[] }>
}

/** Reads the planning file of a change into `doc`; false (and a toast) when it is not one. */
const loadDoc = async ($: Engine, change: Change, file: string): Promise<boolean> => {
  const path = resolveFile(change, file)
  const text = path === undefined ? undefined : await readText($, path)

  if (text === undefined) {
    $.ui.toast(`${ICON.warn} ${file} não existe mais`)

    return false
  }
  await update($, doc, () => ({ change: change.name, file, text, hash: hashText(text) }))

  return true
}

/**
 * Keeps the open file in step with the disk, and drops the reconcile marks of
 * changes no longer active. A file that is gone sends the tab back to its list.
 */
const syncDoc = async ($: Engine, state: Project): Promise<void> => {
  const names = new Set(state.changes.map(change => change.name))
  const chosen = await read($, view)

  if (Object.keys(chosen.reconcile).some(name => !names.has(name))) {
    await update($, view, current => ({
      ...current,
      reconcile: Object.fromEntries(Object.entries(current.reconcile).filter(([name]) => names.has(name))),
    }))
  }
  const shown = await read($, doc)

  if (shown.file === '') {
    return
  }
  const change = state.changes.find(one => one.name === shown.change)
  const path = change === undefined ? undefined : resolveFile(change, shown.file)
  const text = path === undefined ? undefined : await readText($, path)

  if (text === undefined) {
    await update($, doc, () => EMPTY_DOC)
    await update($, view, current =>
      current.file === shown.file
        ? { ...current, file: '', editing: false, editConflict: false, editBase: '', draft: '' }
        : current,
    )
    $.ui.toast(`${ICON.warn} ${shown.file} não existe mais`)

    return
  }
  const hash = hashText(text)

  if (hash !== shown.hash) {
    await update($, doc, () => ({ ...shown, text, hash }))
  }
}

/** Marks a file of a change as edited from the pane, once. */
const addReconcile = ($: Engine, change: string, file: string): Promise<View> =>
  update($, view, current => {
    const files = current.reconcile[change] ?? []

    return files.includes(file) ? current : { ...current, reconcile: { ...current.reconcile, [change]: [...files, file] } }
  })

const shellQuote = (text: string): string => `'${text.replaceAll("'", `'\\''`)}'`

const failed = ($: Engine, what: string, ran: Ran): boolean => {
  if (ran.exitCode === 0) {
    return false
  }
  $.ui.toast(`${ICON.warn} ${what}: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`)

  return true
}

// The files open in Helix right now, so one is not opened twice.
const helixOpen = new Set<string>()

/**
 * Opens the file in Helix, as claude-ide does: a herdr pane zoomed over the
 * tab that closes itself when Helix exits, or the desktop's terminal outside
 * herdr. `onClosed` runs once the editor is gone.
 */
export const openHelix = async (
  $: Engine,
  cwd: string,
  path: string,
  onClosed: () => Promise<void>,
): Promise<void> => {
  if (helixOpen.has(path)) {
    $.ui.toast(`${ICON.warn} já aberto no Helix`)

    return
  }
  if ((await run($, ['sh', '-c', 'command -v hx'], cwd)).exitCode !== 0) {
    $.ui.toast(`${ICON.warn} Helix (hx) não encontrado`)

    return
  }
  helixOpen.add(path)
  let isClosed = false
  const close = async () => {
    if (isClosed) {
      return
    }
    isClosed = true
    helixOpen.delete(path)
    await onClosed()
  }
  const herdrPane = await $.env.get('HERDR_PANE_ID')

  if (herdrPane === undefined || herdrPane === '') {
    void (async () => {
      try {
        for await (const _ of $.process.spawn({ argv: ['xdg-terminal-exec', 'hx', path], cwd })) {
          // The window's life is the loop's; nothing to read.
        }
      } catch (error) {
        helixOpen.delete(path)
        $.ui.toast(`${ICON.warn} Helix: ${String(error)}`)

        return
      }
      await close()
    })()

    return
  }
  const split = await run($, ['herdr', 'pane', 'split', herdrPane, '--direction', 'right', '--cwd', cwd, '--focus'], cwd)
  const id = /"pane_id":"([^"]+)"/.exec(split.stdout)?.[1]

  if (failed($, 'herdr', split) || id === undefined) {
    if (split.exitCode === 0) {
      $.ui.toast(`${ICON.warn} herdr não disse qual pane abriu`)
    }
    helixOpen.delete(path)

    return
  }
  await run($, ['herdr', 'pane', 'zoom', id, '--on'], cwd)

  if (failed($, 'herdr', await run($, ['herdr', 'pane', 'run', id, `hx ${shellQuote(path)}; exit`], cwd))) {
    await run($, ['herdr', 'pane', 'close', id], cwd)
    helixOpen.delete(path)

    return
  }
  const startedAt = Date.now()
  const watch = $.clock.every(HELIX_POLL_MS, () => {
    void (async () => {
      if (Date.now() - startedAt > HELIX_MAX_MS) {
        watch.cancel()
        helixOpen.delete(path)

        return
      }
      if ((await run($, ['herdr', 'pane', 'get', id], cwd)).exitCode !== 0) {
        watch.cancel()
        await close()
      }
    })()
  })
}

// What the quick edit field holds as the person types: kept off the atoms so
// a key press redraws nothing.
let typing = ''

/** Reads openspec again, and writes only what changed. */
const refresh = async ($: Engine): Promise<void> => {
  if (isRefreshing) {
    isRefreshAgain = true

    return
  }
  isRefreshing = true

  try {
    const cwd = await $.session.cwd()
    const listed = parseJson((await run($, ['openspec', 'list', '--json'], cwd)).stdout) as
      | { changes?: Listed[]; root?: { path?: string } | null }
      | undefined
    const fresh: Project = { ...EMPTY_PROJECT }

    if (listed === undefined) {
      fresh.error = 'não consegui rodar `openspec list --json`'
    } else if (listed.root !== null && listed.root !== undefined) {
      fresh.isProject = true
      fresh.root = listed.root.path ?? cwd
      const [status, archived] = await Promise.all([
        run($, ['openspec', 'status', '--all', '--json'], fresh.root),
        run($, ['openspec', 'list', '--archived', '--json'], fresh.root),
      ])
      const statuses = new Map(
        ((parseJson(status.stdout) as { changes?: Status[] } | undefined)?.changes ?? []).map(one => [
          one.changeName ?? '',
          one,
        ]),
      )
      fresh.archived = ((parseJson(archived.stdout) as { changes?: Listed[] } | undefined)?.changes ?? [])
        .map(one => one.name ?? '')
        .filter(Boolean)
      fresh.changes = await Promise.all(
        (listed.changes ?? []).map(async (one): Promise<Change> => {
          const name = one.name ?? ''
          const told = statuses.get(name)
          const root = told?.changeRoot ?? `${fresh.root}/openspec/changes/${name}`
          const [intent, review, tasks, files] = await Promise.all([
            readText($, `${root}/INTENT.md`),
            readText($, `${root}/REVIEW.md`),
            readText($, `${root}/tasks.md`),
            listPlanningFiles($, root),
          ])
          const artifacts: Artifact[] = (told?.artifacts ?? []).map(artifact => ({
            id: artifact.id ?? '',
            status: artifact.status ?? '',
            requires: artifact.requires ?? [],
          }))
          const capabilities = (told?.artifactPaths?.specs?.existingOutputPaths ?? [])
            .map(path => /\/specs\/(.+)\/spec\.md$/.exec(path)?.[1] ?? '')
            .filter(Boolean)

          return {
            name,
            completedTasks: one.completedTasks ?? 0,
            totalTasks: one.totalTasks ?? 0,
            lastModified: one.lastModified ?? '',
            status: one.status ?? '',
            schema: told?.schemaName ?? '',
            root,
            isPlanningComplete: told?.isPlanningComplete ?? false,
            artifacts,
            capabilities,
            hasIntent: intent !== undefined,
            intent: intent === undefined ? '' : parseIntent(intent),
            dependsOn: intent === undefined ? [] : parseDependsOn(intent),
            review: parseReview(review),
            tasks: parseTasks(tasks),
            files,
          }
        }),
      )
    } else {
      fresh.root = cwd
    }
    const before = JSON.stringify(await read($, project))

    if (JSON.stringify(fresh) !== before) {
      await update($, project, () => fresh)
    }
    if (fresh.isProject) {
      await syncDoc($, fresh)
    }
  } catch (error) {
    $.ui.log(`${PLUGIN}: ${String(error)}`, { to: 'debug' })
  } finally {
    isRefreshing = false
  }
  if (isRefreshAgain) {
    isRefreshAgain = false
    await refresh($)
  }
}

const patch = ($: Engine, change: Partial<View>): Promise<View> =>
  update($, view, current => ({ ...current, ...change }))

const CHANGE_PATH = /openspec\/changes\/(?!archive\/)([a-z0-9][\w.-]*)/i
const CHANGE_FLAG = /--change[= ]+["']?([a-z0-9][\w.-]*)/i

/** The change a tool call works on, and in what words, if any. */
export const changeOfCall = (tool: string, input: Record<string, unknown>): Activity | undefined => {
  const command = typeof input.command === 'string' ? input.command : ''
  const path = typeof input.file_path === 'string' ? input.file_path : typeof input.path === 'string' ? input.path : ''
  const text = `${command} ${path}`
  const change = CHANGE_PATH.exec(text)?.[1] ?? CHANGE_FLAG.exec(command)?.[1]

  if (change === undefined) {
    return undefined
  }
  const what =
    path !== ''
      ? `${tool === 'Read' ? 'lendo' : 'editando'} ${basename(path)}`
      : /openspec\s+instructions\s+apply/.test(command)
        ? 'implementando'
        : /openspec\s+archive/.test(command)
          ? 'arquivando'
          : /openspec\s+validate/.test(command)
            ? 'validando'
            : 'openspec'

  return { change, what, at: Date.now() }
}


const openPane = ($: Engine, isFocusAsked = false) =>
  $.ui.open({
    id: PANE,
    title: TITLE,
    columns: 46,
    backgroundColor: 'transparent',
    ...(isFocusAsked ? { focus: true as const } : {}),
  })

const focusField = async ($: Engine, key: string): Promise<void> => {
  await openPane($, true)

  try {
    await $.ui.focus({ requestId: PANE, key })
  } catch {
    // A surface without a focus ring: the field is still a click away.
  }
}

/** Hands the prompt to the session as if the person typed it. */
const ask = async ($: Engine, text: string, told: string): Promise<void> => {
  try {
    await $.prompt.submit({ text, asUser: true })
    $.ui.toast(`${ICON.bolt} ${told}`)
  } catch (error) {
    $.ui.toast(`${ICON.warn} ${String(error)}`)
  }
}

const isRunning = (change: string, now: Activity): boolean =>
  now.change === change && Date.now() - now.at < RUNNING_MS

const bar = (done: number, total: number): string => {
  const filled = total === 0 ? 0 : Math.round((done / total) * BAR)

  return `${'▰'.repeat(filled)}${'▱'.repeat(BAR - filled)}`
}

const artifactColor = (status: string): string =>
  status === 'done' ? GREEN : status === 'ready' ? YELLOW : status === 'skipped' ? MUTED : RED

const artifactMark = (status: string): string =>
  status === 'done' ? ICON.check : status === 'ready' ? ICON.open : status === 'skipped' ? '–' : ICON.lock

type DepState = 'archived' | 'pending' | 'done' | 'missing'

const depState = (name: string, state: Project): DepState => {
  const active = state.changes.find(change => change.name === name)

  if (active !== undefined) {
    return active.totalTasks > 0 && active.completedTasks === active.totalTasks ? 'done' : 'pending'
  }

  return state.archived.some(one => one === name || stripDate(one) === name) ? 'archived' : 'missing'
}

const blockersOf = (change: Change, state: Project): string[] =>
  change.dependsOn.filter(dep => {
    const told = depState(dep, state)

    return told === 'pending' || told === 'missing'
  })

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'spec',
      description: 'Abre ou fecha o painel do OpenSpec (changes, tarefas, dependências)',
    })

    // Desktop and mobile paint the look; the terminal gets the theme's colors
    // from the pane and the status line.
    await followTheme($, true)
    $.clock.every(THEME_MS, () => void followTheme($))
    await patch($, { busy: '', armed: '' })
    void (async () => {
      await refresh($)

      // Opens by itself only where there is OpenSpec to show.
      if ((await read($, project)).isProject) {
        await $.ui.close({ id: PANE }).catch(() => undefined)
        await openPane($)
      }
    })()
    $.clock.every(REFRESH_MS, () => void refresh($))

    return next(e)
  })

  on('command.run', { command: 'spec' }, async $ => {
    const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)

    if (isOpen) {
      await $.ui.close({ id: PANE })

      return { text: 'Painel do OpenSpec fechado.' }
    }
    await openPane($)
    void refresh($)

    return { text: 'Painel do OpenSpec aberto.' }
  })

  // Extends the openspec skills where the engine hands them to the model.
  on('skill.prompt', { skill: /(^|:)openspec-propose$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + PROPOSE_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-apply-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + APPLY_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-update-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + UPDATE_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-archive-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + ARCHIVE_EXTENSION }
  }).catch(($, e, next) => next(e))

  // Watches which change the session works on, and reads openspec again
  // once a call on one ends.
  on('tool.call', async ($, e, next) => {
    const now = changeOfCall(String(e.tool), e as unknown as Record<string, unknown>)

    if (now === undefined) {
      return next(e)
    }
    await update($, activity, () => now)
    const ran = await next(e)
    void refresh($)

    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    await seatPalette($)
    const state = await read($, project)
    const now = await read($, activity)
    const beneath = await next(e)

    if (!state.isProject || state.changes.length === 0) {
      return beneath
    }
    const running = state.changes.find(change => isRunning(change.name, now))
    const open = state.changes.reduce((sum, change) => sum + change.review.open, 0)

    return (
      <Box flexDirection="column">
        {beneath}
        <Box flexDirection="row" gap={1}>
          <Text color={PINK} bold>
            {ICON.logo} spec
          </Text>
          <Text color={CYAN}>
            {state.changes.length} change{state.changes.length === 1 ? '' : 's'}
          </Text>
          {running !== undefined && (
            <Text color={GREEN}>
              {ICON.dot} {running.name} {running.completedTasks}/{running.totalTasks}
            </Text>
          )}
          {open > 0 && (
            <Text color={ORANGE}>
              {ICON.review} {open} aberta{open === 1 ? '' : 's'}
            </Text>
          )}
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input, Progress, Markdown } = $.ui.resolve(e)
    await seatPalette($)
    const chosen = await read($, view)
    const shown = await read($, doc)
    const state = await read($, project)
    const now = await read($, activity)
    const version = await readVersion($)
    const width = Math.max(24, e.props.bodyColumns)
    const paneRows = e.props.placement === 'inline' ? 24 : e.props.scroll.bodyRows
    // While a quick edit is open, letters belong to the field.
    const hk = (key: string | undefined) => (chosen.editing ? undefined : key)

    // Running first, then the most recently touched.
    const changes = [...state.changes].sort((a, b) =>
      isRunning(a.name, now) !== isRunning(b.name, now)
        ? isRunning(a.name, now)
          ? -1
          : 1
        : b.lastModified.localeCompare(a.lastModified),
    )
    const current = changes.find(change => change.name === chosen.selected) ?? changes[0]

    // Moving away from a quick edit would drop what was typed.
    const isEditLocked = (): boolean => {
      if (!chosen.editing) {
        return false
      }
      $.ui.toast(`${ICON.warn} grave ou cancele a edição antes`)

      return true
    }

    const select = async (by: 1 | -1) => {
      if (changes.length === 0 || isEditLocked()) {
        return
      }
      const at = changes.findIndex(change => change.name === current?.name)
      const to = (at + by + changes.length) % changes.length
      const selected = changes[to]?.name ?? ''
      await patch($, { selected, armed: '', file: '' })
      await $.ui.scroll({ to: { key: `change:${selected}` }, in: PANE }).catch(() => undefined)
    }
    const setTab = async (tab: Tab) => {
      if (isEditLocked()) {
        return
      }
      if (chosen.tab === tab && !e.props.isFocused) {
        await openPane($, true)
      }
      await patch($, { tab, armed: '' })
    }

    const apply = async () => {
      if (current === undefined) {
        return
      }
      const blockers = blockersOf(current, state)

      if (blockers.length > 0 && chosen.armed !== `apply:${current.name}`) {
        await patch($, { armed: `apply:${current.name}` })
        $.ui.toast(`${ICON.lock} depende de ${blockers.join(', ')}: pressione de novo para executar mesmo assim`)

        return
      }
      await patch($, { armed: '' })
      await ask(
        $,
        `Use a skill openspec-apply-change para implementar a change "${current.name}".`,
        `executando ${current.name}`,
      )
    }
    const review = async () => {
      if (current === undefined) {
        return
      }
      await ask(
        $,
        `Use a skill spec:review para fazer a revisão elephant-goldfish da change "${current.name}".`,
        `revisão de ${current.name} pedida`,
      )
    }
    const archive = async () => {
      if (current === undefined) {
        return
      }
      if (chosen.armed !== `archive:${current.name}`) {
        await patch($, { armed: `archive:${current.name}` })

        return
      }
      await patch($, { armed: '' })
      await ask(
        $,
        `Use a skill openspec-archive-change para arquivar a change "${current.name}".`,
        `arquivando ${current.name}`,
      )
    }
    const validate = async () => {
      if (current === undefined) {
        return
      }
      await patch($, { busy: `validando ${current.name}…` })
      const ran = await run($, ['openspec', 'validate', current.name, '--json'], state.root)
      const told = parseJson(ran.stdout) as
        | { items?: { valid?: boolean; issues?: { level?: string; message?: string }[] }[] }
        | undefined
      const item = told?.items?.[0]
      const problems = (item?.issues ?? []).filter(issue => issue.level !== 'INFO')
      await patch($, { busy: '' })
      $.ui.toast(
        item === undefined
          ? `${ICON.warn} validate: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`
          : item.valid === true && problems.length === 0
            ? `${ICON.valid} ${current.name} válida`
            : `${ICON.warn} ${current.name}: ${problems.length} problema(s) — ${firstLine(problems[0]?.message ?? '')}`,
      )
    }
    // ── Files tab ──
    const openFile = async (file: string) => {
      if (current === undefined || isEditLocked()) {
        return
      }
      if (file !== '' && !(await loadDoc($, current, file))) {
        await patch($, { tab: 'files', file: '' })

        return
      }
      await patch($, { tab: 'files', file, armed: '' })
    }
    const ARTIFACT_FILES: Record<string, string> = {
      intent: 'INTENT.md',
      proposal: 'proposal.md',
      design: 'design.md',
      tasks: 'tasks.md',
      review: 'REVIEW.md',
    }
    const filesOf = (change: Change, id: string): string[] =>
      change.files.filter(file => (id === 'specs' ? file.startsWith('specs/') : file === ARTIFACT_FILES[id]))
    const openArtifact = async (id: string) => {
      if (current === undefined) {
        return
      }
      const files = filesOf(current, id)
      await openFile(files.length === 1 ? (files[0] ?? '') : '')
    }

    const stopEdit = () => patch($, { editing: false, editConflict: false, editBase: '', draft: '' })
    const startEdit = async () => {
      if (current === undefined || !(await loadDoc($, current, chosen.file))) {
        return
      }
      const fresh = await read($, doc)
      typing = forField(fresh.text)
      await patch($, { editing: true, editBase: fresh.hash, editConflict: false, draft: typing })
    }
    const reload = async () => {
      if (current === undefined || !(await loadDoc($, current, chosen.file))) {
        return
      }
      const fresh = await read($, doc)
      typing = forField(fresh.text)
      await patch($, { editBase: fresh.hash, editConflict: false, draft: typing })
    }
    const save = async (typed: string, isForced: boolean) => {
      if (current === undefined) {
        return
      }
      const path = resolveFile(current, chosen.file)

      if (path === undefined) {
        await stopEdit()
        await patch($, { file: '' })

        return
      }
      const disk = (await readText($, path)) ?? ''

      if (!isForced && hashText(disk) !== chosen.editBase) {
        typing = typed
        await patch($, { draft: typed, editConflict: true })
        $.ui.toast(`${ICON.warn} ${fileLabel(chosen.file)} mudou no disco: sobrescrever, recarregar ou cancelar`)

        return
      }
      const next = toSave(disk, typed)

      if (next !== disk) {
        try {
          await $.fs.write(path, next)
        } catch (error) {
          $.ui.toast(`${ICON.warn} ${String(error)}`)

          return
        }
        await addReconcile($, current.name, chosen.file)
      }
      await stopEdit()
      await loadDoc($, current, chosen.file)
      void refresh($)
    }
    const helix = async () => {
      if (current === undefined) {
        return
      }
      const path = resolveFile(current, chosen.file)

      if (path === undefined) {
        return
      }
      // What the editor is judged against, captured now: the person may move on.
      const before = hashText((await readText($, path)) ?? '')
      const change = current.name
      const file = chosen.file
      await openHelix($, current.root, path, async () => {
        const after = await readText($, path)

        if (after !== undefined && hashText(after) !== before) {
          await addReconcile($, change, file)
        }
        await refresh($)
      })
    }
    const pending = current === undefined ? [] : (chosen.reconcile[current.name] ?? [])
    const reconcile = async () => {
      if (current === undefined || pending.length === 0) {
        return
      }
      const name = current.name
      await update($, view, now => ({
        ...now,
        reconcile: Object.fromEntries(Object.entries(now.reconcile).filter(([one]) => one !== name)),
      }))
      await ask(
        $,
        `Use a skill openspec-update-change na change "${name}": editei à mão ${pending.join(', ')}. Reconcilie os outros artefatos e o INTENT.md com essa edição.`,
        `reconciliação de ${name} pedida`,
      )
    }

    const propose = async (typed: string) => {
      const text = typed.trim()

      if (text === '') {
        return
      }
      await ask($, `Use a skill openspec-propose para propor uma nova change: ${text}`, 'proposta enviada')
    }

    const TABS: readonly (readonly [Tab, string, string, Key])[] = [
      ['changes', ICON.changes, 'Changes', KEYS.changes],
      ['detail', ICON.detail, 'Detalhe', KEYS.detail],
      ['files', ICON.file, 'Arquivos', KEYS.files],
      ['deps', ICON.deps, 'Deps', KEYS.deps],
    ]

    const header = (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Box key="brand" flexDirection="row">
            <Text color={PINK} bold>
              {ICON.logo} {TITLE}
            </Text>
            {version !== '' && <Text color={MUTED}> v{version}</Text>}
          </Box>
          <Button key="refresh" plain hotkey={hk(KEYS.refresh.hotkey)} action={KEYS.refresh.action} onPress={() => refresh($)}>
            <Text color={CYAN}>{ICON.refresh}</Text>
          </Button>
        </Box>
        <Text color={PURPLE} wrap="truncate-end">
          {ICON.folder} {basename(state.root)}
          {state.isProject ? `  ${ICON.changes} ${state.changes.length} ativas · ${state.archived.length} arquivadas` : ''}
        </Text>
        <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
          {TABS.map(([tab, icon, label, key]) => (
            <Button key={`tab-${tab}`} plain hotkey={hk(key.hotkey)} action={key.action} onPress={() => setTab(tab)}>
              {chosen.tab === tab ? (
                <Text color={INK} backgroundColor={CYAN} bold>
                  {` ${icon} ${label} `}
                </Text>
              ) : (
                <Text color={MUTED}>
                  {icon} {label}
                </Text>
              )}
            </Button>
          ))}
        </Box>
        <Text color={PINK} wrap="clip">
          {'━'.repeat(width)}
        </Text>
        {chosen.busy !== '' && (
          <Text color={YELLOW}>
            {ICON.spin} {chosen.busy}
          </Text>
        )}
      </Box>
    )

    const empty = (words: string) => (
      <Text color={MUTED} italic>
        {words}
      </Text>
    )

    const reviewChip = (change: Change) =>
      !change.review.exists ? (
        <Text color={MUTED}> {ICON.review}–</Text>
      ) : change.review.open > 0 ? (
        <Text color={ORANGE} bold>
          {' '}
          {ICON.review}
          {change.review.open}
        </Text>
      ) : (
        <Text color={GREEN}> {ICON.review}{ICON.check}</Text>
      )

    const chips = (change: Change) => (
      <Text>
        <Text color={change.hasIntent ? GREEN : RED}>I</Text>
        {change.artifacts.map(artifact => (
          <Text color={artifactColor(artifact.status)}>{(artifact.id[0] ?? '?').toUpperCase()}</Text>
        ))}
      </Text>
    )

    const reconcileButton =
      pending.length > 0 ? (
        <Button key="act-reconcile" plain onPress={reconcile}>
          <Text color={ORANGE} bold>
            {ICON.sync} reconciliar ({pending.length})
          </Text>
        </Button>
      ) : undefined

    const actions = (
      <Box flexDirection="row" columnGap={2} flexWrap="wrap" marginTop={1}>
        <Button key="act-apply" plain onPress={apply}>
          <Text color={INK} backgroundColor={GREEN} bold>
            {` ${ICON.play} executar `}
          </Text>
        </Button>
        <Button key="act-review" plain onPress={review}>
          <Text color={PINK} bold>
            {ICON.review} revisar
          </Text>
        </Button>
        <Button key="act-validate" plain onPress={validate}>
          <Text color={CYAN}>{ICON.valid} validar</Text>
        </Button>
        <Button key="act-archive" plain onPress={archive}>
          <Text color={chosen.armed === `archive:${current?.name ?? ''}` ? ORANGE : PURPLE} bold={chosen.armed === `archive:${current?.name ?? ''}`}>
            {ICON.archive} {chosen.armed === `archive:${current?.name ?? ''}` ? 'arquivar? confirmar' : 'arquivar'}
          </Text>
        </Button>
      </Box>
    )

    const notProject = (
      <Box flexDirection="column">
        {empty(state.error !== '' ? state.error : 'Esta pasta não usa OpenSpec (sem openspec/).')}
        <Text color={MUTED}>Rode `openspec init` para começar.</Text>
      </Box>
    )

    const changesTab = () => (
      <Box flexDirection="column">
        {changes.length === 0 && empty('Nenhuma change ativa.')}
        {changes.map(change => {
          const isCurrent = change.name === current?.name
          const running = isRunning(change.name, now)
          const blockers = blockersOf(change, state)

          return (
            <Box key={`row:${change.name}`} flexDirection="column" marginBottom={1}>
              <Button
                key={`change:${change.name}`}
                plain
                onPress={async () => {
                  if (isEditLocked()) {
                    return
                  }
                  await patch($, {
                    selected: change.name,
                    tab: 'detail',
                    armed: '',
                    file: change.name === current?.name ? chosen.file : '',
                  })
                }}
              >
                {isCurrent ? (
                  <Text color={PINK} bold>
                    {'❯ '}
                  </Text>
                ) : (
                  '  '
                )}
                <Text color={running ? GREEN : CYAN} bold>
                  {change.name}
                </Text>
                {running ? <Text color={GREEN}> {ICON.dot}</Text> : ''}
                {blockers.length > 0 ? <Text color={RED}> {ICON.lock}</Text> : ''}
              </Button>
              <Box flexDirection="row" columnGap={1} marginLeft={2}>
                <Text color={change.totalTasks > 0 && change.completedTasks === change.totalTasks ? GREEN : YELLOW}>
                  {bar(change.completedTasks, change.totalTasks)}
                </Text>
                <Text color={MUTED}>
                  {change.completedTasks}/{change.totalTasks}
                </Text>
                {chips(change)}
                {reviewChip(change)}
              </Box>
              {running && (
                <Text color={GREEN} wrap="truncate-end">
                  {'  '}
                  {ICON.bolt} {now.what}
                </Text>
              )}
            </Box>
          )
        })}
        {current !== undefined && actions}
        <Text color={PINK} wrap="clip">
          {'─'.repeat(width)}
        </Text>
        <Button
          key="new-focus"
          plain
          hotkey={hk(KEYS.create.hotkey)}
          action={KEYS.create.action}
          onPress={() => {
            if (!isEditLocked()) {
              void focusField($, 'new-change')
            }
          }}
        >
          <Text color={PINK}>{ICON.plus} nova change (INTENT.md + proposta)</Text>
        </Button>
        <Input
          key="new-change"
          rows={3}
          placeholder="o que você quer construir?"
          submitLabel="propor"
          onSubmit={value => {
            void propose(value)
          }}
        />
      </Box>
    )

    // A Detail row that has a file opens it in the Files tab.
    const artifactRow = (id: string, row: ReturnType<typeof Text>) =>
      current !== undefined && filesOf(current, id).length > 0 ? (
        <Button key={`artifact:${id}`} plain onPress={() => openArtifact(id)}>
          {row}
        </Button>
      ) : (
        row
      )

    const filesTab = () => {
      if (current === undefined) {
        return empty('Nenhuma change ativa.')
      }
      const isOpen =
        chosen.file !== '' &&
        current.files.includes(chosen.file) &&
        shown.change === current.name &&
        shown.file === chosen.file

      if (!isOpen) {
        return (
          <Box flexDirection="column">
            <Text color={CYAN} bold wrap="truncate-end">
              {ICON.changes} {current.name}
            </Text>
            {current.files.length === 0 && empty('Nenhum arquivo de planejamento.')}
            {current.files.map(file => (
              <Button key={`file:${file}`} plain onPress={() => openFile(file)}>
                <Text color={file === 'INTENT.md' ? PURPLE : CYAN} wrap="truncate-end">
                  {ICON.file} {fileLabel(file)}
                </Text>
              </Button>
            ))}
            {reconcileButton}
          </Box>
        )
      }
      const isLong = shown.text.length > MAX_DOC_CHARS
      // Markdown takes tab and newline as its only control characters.
      const body = forField(isLong ? shown.text.slice(0, MAX_DOC_CHARS) : shown.text).replace(
        /[\u0000-\u0008\u000b-\u001f\u007f]/g,
        '',
      )
      const editor = (
        <Box flexDirection="column">
          {shown.hash !== chosen.editBase && (
            <Text key="edit-stale" color={ORANGE} wrap="wrap">
              {ICON.warn} o arquivo mudou no disco desde que a edição começou
            </Text>
          )}
          <Input
            key="edit-file"
            rows={Math.max(6, paneRows - 14)}
            value={chosen.draft}
            autoFocus
            submitLabel="gravar"
            onInput={value => {
              typing = value
            }}
            onSubmit={value => {
              void save(value, false)
            }}
          />
          <Box flexDirection="row" columnGap={2} flexWrap="wrap">
            {chosen.editConflict && (
              <Button key="edit-overwrite" plain onPress={() => save(typing, true)}>
                <Text color={RED} bold>
                  sobrescrever
                </Text>
              </Button>
            )}
            {chosen.editConflict && (
              <Button key="edit-reload" plain onPress={reload}>
                <Text color={CYAN}>recarregar</Text>
              </Button>
            )}
            <Button key="edit-cancel" plain onPress={stopEdit}>
              <Text color={MUTED}>cancelar</Text>
            </Button>
          </Box>
        </Box>
      )

      return (
        <Box flexDirection="column">
          <Box flexDirection="row" columnGap={2}>
            <Button key="file-back" plain onPress={() => openFile('')}>
              <Text color={MUTED}>{ICON.back} voltar</Text>
            </Button>
            <Text key="file-name" color={CYAN} bold wrap="truncate-end">
              {ICON.file} {fileLabel(chosen.file)}
            </Text>
          </Box>
          {chosen.editing ? (
            editor
          ) : (
            <Box flexDirection="column">
              <Box flexDirection="row" columnGap={2} flexWrap="wrap">
                <Button key="act-helix" plain onPress={helix}>
                  <Text color={PINK} bold>
                    {ICON.edit} helix
                  </Text>
                </Button>
                {!isLong && (
                  <Button key="act-edit" plain onPress={startEdit}>
                    <Text color={CYAN}>{ICON.edit} editar aqui</Text>
                  </Button>
                )}
                {reconcileButton}
              </Box>
              {isLong && (
                <Text key="file-long" color={ORANGE} wrap="wrap">
                  {ICON.warn} arquivo grande: só os primeiros {MAX_DOC_CHARS} caracteres; abra no helix para ver e
                  editar tudo
                </Text>
              )}
              <Box marginTop={1}>
                <Markdown key="file-body" text={body} />
              </Box>
            </Box>
          )}
        </Box>
      )
    }

    const detailTab = () => {
      if (current === undefined) {
        return empty('Nenhuma change ativa.')
      }
      const blockers = blockersOf(current, state)
      const done = current.totalTasks > 0 && current.completedTasks === current.totalTasks
      // The tasks, a finished section folded into its heading.
      const rows: { key: string; text: string; color: string; bold?: boolean }[] = []
      const sections: { heading: Task | undefined; items: Task[] }[] = []

      for (const task of current.tasks) {
        if (task.isHeading || sections.length === 0) {
          sections.push({ heading: task.isHeading ? task : undefined, items: [] })
        }
        if (!task.isHeading) {
          sections[sections.length - 1]?.items.push(task)
        }
      }
      for (const [index, section] of sections.entries()) {
        const finished = section.items.filter(item => item.isDone).length
        const isFinished = section.items.length > 0 && finished === section.items.length

        if (section.heading !== undefined) {
          rows.push({
            key: `h${index}`,
            text: `${isFinished ? ICON.check : ICON.dot} ${section.heading.text}  ${finished}/${section.items.length}`,
            color: isFinished ? GREEN : CYAN,
            bold: !isFinished,
          })
        }
        if (!isFinished) {
          for (const [at, item] of section.items.entries()) {
            rows.push({
              key: `t${index}.${at}`,
              text: `  ${item.isDone ? ICON.check : ICON.open} ${item.text}`,
              color: item.isDone ? MUTED : 'text',
            })
          }
        }
      }

      return (
        <Box flexDirection="column">
          <Text color={isRunning(current.name, now) ? GREEN : CYAN} bold wrap="truncate-end">
            {ICON.changes} {current.name}
          </Text>
          <Text color={MUTED} wrap="truncate-end">
            {current.schema} · {current.status}
            {isRunning(current.name, now) ? ` · ${ICON.dot} ${now.what}` : ''}
          </Text>
          {current.hasIntent ? (
            <Text key="intent-line" color={PURPLE} wrap="wrap">
              {ICON.intent} {current.intent || 'INTENT.md sem objetivo'}
            </Text>
          ) : (
            <Text color={RED}>{ICON.intent} sem INTENT.md (rode /spec:intent)</Text>
          )}
          {current.dependsOn.length > 0 && (
            <Text color={blockers.length > 0 ? RED : GREEN} wrap="wrap">
              {blockers.length > 0 ? ICON.lock : ICON.link} depende de {current.dependsOn.join(', ')}
            </Text>
          )}
          <Box marginTop={1}>
            <Progress
              label="tarefas"
              value={current.completedTasks}
              max={Math.max(1, current.totalTasks)}
              valueText={`${current.completedTasks}/${current.totalTasks}`}
            />
          </Box>

          <Box marginTop={1}>
            <Text color={PINK} bold>
              Artefatos
            </Text>
          </Box>
          {artifactRow(
            'intent',
            <Text color={current.hasIntent ? GREEN : RED}>
              {current.hasIntent ? ICON.check : ICON.cross} intent
            </Text>,
          )}
          {current.artifacts.map(artifact =>
            artifactRow(
              artifact.id,
              <Text key={`artifact-line:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
                {artifactMark(artifact.status)} {artifact.id}
                {artifact.requires.length > 0 ? <Text color={MUTED}> ⇐ {artifact.requires.join(', ')}</Text> : ''}
              </Text>,
            ),
          )}
          {artifactRow(
            'review',
            <Text color={!current.review.exists ? MUTED : current.review.open > 0 ? ORANGE : GREEN}>
              {current.review.exists ? (current.review.open > 0 ? ICON.review : ICON.check) : ICON.open} review
              {current.review.exists
                ? ` ${current.review.answered} respondida(s), ${current.review.open} aberta(s)`
                : ' ainda não revisada'}
            </Text>,
          )}
          {current.review.openQuestions.map((question, index) => (
            <Text key={`q${index}`} color={ORANGE} wrap="wrap">
              {'  '}? {question}
            </Text>
          ))}

          {actions}
          {reconcileButton}

          <Box marginTop={1}>
            <Text color={PINK} bold>
              Tarefas {done ? ICON.check : ''}
            </Text>
          </Box>
          {rows.length === 0 && empty('tasks.md ainda não existe.')}
          {rows.slice(0, MAX_TASK_ROWS).map(row => (
            <Text key={row.key} color={row.color} bold={row.bold === true} wrap="truncate-end">
              {row.text}
            </Text>
          ))}
          {rows.length > MAX_TASK_ROWS && <Text color={MUTED}>… mais {rows.length - MAX_TASK_ROWS} linha(s)</Text>}
        </Box>
      )
    }

    const depsTab = () => {
      const { order, cycle } = buildOrder(changes)
      const blocks = (name: string) => changes.filter(change => change.dependsOn.includes(name)).map(change => change.name)
      const byCapability = new Map<string, string[]>()

      for (const change of changes) {
        for (const capability of change.capabilities) {
          byCapability.set(capability, [...(byCapability.get(capability) ?? []), change.name])
        }
      }
      const shared = [...byCapability].filter(([, names]) => names.length > 1)
      const DEP_LOOK: Record<DepState, readonly [string, string, string]> = {
        archived: [ICON.check, GREEN, 'arquivada'],
        done: [ICON.check, CYAN, 'tarefas prontas'],
        pending: [ICON.lock, YELLOW, 'em andamento'],
        missing: [ICON.cross, RED, 'não encontrada'],
      }

      return (
        <Box flexDirection="column">
          <Text color={PINK} bold>
            {ICON.link} Entre changes
          </Text>
          {changes.length === 0 && empty('Nenhuma change ativa.')}
          {changes.map(change => {
            const blocked = blocks(change.name)

            return (
              <Box key={`dep:${change.name}`} flexDirection="column">
                <Text color={blockersOf(change, state).length > 0 ? RED : CYAN} bold wrap="truncate-end">
                  {blockersOf(change, state).length > 0 ? ICON.lock : ICON.dot} {change.name}
                </Text>
                {change.dependsOn.length === 0 && blocked.length === 0 && (
                  <Text color={MUTED}>{'   '}sem dependências</Text>
                )}
                {change.dependsOn.map(dep => {
                  const [icon, color, words] = DEP_LOOK[depState(dep, state)]

                  return (
                    <Text key={`${change.name}<${dep}`} color={color} wrap="truncate-end">
                      {'   ⇐ '}
                      {icon} {dep} <Text color={MUTED}>({words})</Text>
                    </Text>
                  )
                })}
                {blocked.length > 0 && (
                  <Text color={PURPLE} wrap="truncate-end">
                    {'   ⇒ '}bloqueia {blocked.join(', ')}
                  </Text>
                )}
              </Box>
            )
          })}

          <Box marginTop={1}>
            <Text color={PINK} bold>
              {ICON.play} Ordem sugerida
            </Text>
          </Box>
          {order.map((name, index) => (
            <Text key={`order:${name}`} color={CYAN} wrap="truncate-end">
              {String(index + 1).padStart(2)}. {name}
            </Text>
          ))}
          {cycle.length > 0 && (
            <Text color={RED} wrap="wrap">
              {ICON.warn} ciclo em depends_on: {cycle.join(' ⇄ ')}
            </Text>
          )}

          <Box marginTop={1}>
            <Text color={PINK} bold>
              {ICON.warn} Capabilities em comum
            </Text>
          </Box>
          {shared.length === 0 && empty('Nenhuma capability tocada por duas changes.')}
          {shared.map(([capability, names]) => (
            <Text key={`cap:${capability}`} color={ORANGE} wrap="wrap">
              {capability}: <Text color="text">{names.join(', ')}</Text>
            </Text>
          ))}

          {current !== undefined && current.artifacts.length > 0 && (
            <Box flexDirection="column" marginTop={1}>
              <Text color={PINK} bold>
                {ICON.deps} Artefatos de {current.name}
              </Text>
              {current.artifacts.map(artifact => (
                <Text key={`dag:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
                  {artifactMark(artifact.status)} {artifact.id}
                  <Text color={MUTED}>
                    {artifact.requires.length > 0 ? ` ⇐ ${artifact.requires.join(' + ')}` : ' (raiz)'}
                  </Text>
                </Text>
              ))}
            </Box>
          )}
        </Box>
      )
    }

    // The legend of the alt chords: each key is a Button holding the action,
    // so the chord presses it from the prompt, and its hotkey once focused.
    const legendKey = (name: string, key: Key, press: () => unknown, label = key.label) => (
      <Button key={`key-${name}`} plain hotkey={hk(key.hotkey)} action={key.action} onPress={press}>
        <Text color={CYAN}>alt+{key.chord}</Text>
        <Text color={MUTED}> {label}</Text>
      </Button>
    )
    const legendRows = [
      [
        legendKey('up', KEYS.up, () => select(-1)),
        legendKey('down', KEYS.down, () => select(1)),
        <Text key="key-tabs" color={MUTED}>
          <Text color={CYAN}>alt+5-7</Text> abas
        </Text>,
      ],
      [
        legendKey('apply', KEYS.apply, apply),
        legendKey('review', KEYS.review, review),
        legendKey('archive', KEYS.archive, archive),
      ],
      [
        legendKey('create', KEYS.create, () => {
          if (!isEditLocked()) {
            void focusField($, 'new-change')
          }
        }),
        <Text key="key-refresh" color={MUTED}>
          <Text color={CYAN}>alt+{KEYS.refresh.chord}</Text> atualiza
        </Text>,
        legendKey('focus', KEYS.focus, () => void openPane($, true)),
      ],
    ]
    const footerRows = legendRows.length + 1
    const legend = (
      <Box flexDirection="column">
        <Text color={PINK} wrap="clip">
          {'─'.repeat(width)}
        </Text>
        {legendRows.map((row, index) => (
          <Box key={`keys-${index}`} flexDirection="row" columnGap={2} height={1} overflow="hidden">
            {row}
          </Box>
        ))}
      </Box>
    )

    const body = !state.isProject
      ? notProject
      : chosen.tab === 'changes'
        ? changesTab()
        : chosen.tab === 'detail'
          ? detailTab()
          : chosen.tab === 'files'
            ? filesTab()
            : depsTab()

    if (e.props.placement === 'inline') {
      return (
        <Box flexDirection="column">
          {header}
          {body}
          {legend}
        </Box>
      )
    }
    const { offset, bodyRows } = e.props.scroll

    return (
      // Docked, the legend is pinned to the last rows of the pane's window, so
      // the tab scrolls beneath it.
      <Box flexDirection="column" minHeight={Math.max(0, bodyRows)} paddingBottom={footerRows}>
        {header}
        {body}
        <Box
          position="absolute"
          top={Math.max(0, offset + bodyRows - footerRows)}
          left={0}
          width={width}
          height={footerRows}
          flexDirection="column"
        >
          {legend}
        </Box>
      </Box>
    )
  })
}
