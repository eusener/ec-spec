import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type {
  Activity,
  Artifact,
  Change,
  Doc,
  ModeName,
  Project,
  Review,
  Tab,
  Task,
  View,
} from '../types'
import { mergeKeybindings } from './keys.js'
import { NEON_THEME, currentGeneration, loadTheme, lookOf } from './omarchy-theme.js'
import {
  ICON as KIT_ICON,
  MODE_BEAT_MS,
  TONE,
  chip,
  modeDir,
  modeLabel,
  modeText,
  rule,
  tabLabel,
} from './ui-kit.js'
import type { Seg } from './ui-kit.js'

type Engine = EngineInterface

const PLUGIN = 'ec-spec'
const PANE = 'ec-spec'
const TITLE = 'ec-spec'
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

// Nerd Font glyphs, written as escapes so no editor mangles them.
const ICON = {
  ...KIT_ICON,
  logo: '',
  changes: '',
  detail: '',
  deps: '',
  open: '',
  play: '',
  archive: '',
  review: '',
  intent: '',
  bolt: '',
  valid: '',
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
  cursor: '',
  help: false,
  filter: '',
  isFiltering: false,
}
const EMPTY_DOC: Doc = { change: '', file: '', text: '', hash: '' }
const EMPTY_PROJECT: Project = { isProject: false, root: '', changes: [], archived: [], error: '', errorKind: '' }
const EMPTY_ACTIVITY: Activity = { change: '', what: '', at: 0 }

// Change a tag when its value's fields change: a reload keeps what was stored.
const view = atom({ plugin: 'ec-spec', key: 'view' } as const, EMPTY_VIEW, { shape: 'view-3' })
const project = atom({ plugin: 'ec-spec', key: 'project' } as const, EMPTY_PROJECT, {
  shape: 'project-3',
})
// NORMAL (the prompt has the keys), CODE (the pane has them), INSERT (a field has them).
const modeAtom = atom({ plugin: 'ec-spec', key: 'mode' } as const, 'normal' as ModeName, { shape: 'mode-1' })
// True after [-], `-` or the command closed the pane: a row above the prompt offers the way back.
const closedAtom = atom({ plugin: 'ec-spec', key: 'closed' } as const, false, { shape: 'closed-1' })
const doc = atom({ plugin: 'ec-spec', key: 'doc' } as const, EMPTY_DOC, { shape: 'doc-1' })
const activity = atom({ plugin: 'ec-spec', key: 'activity' } as const, EMPTY_ACTIVITY, {
  shape: 'activity-1',
})
const theme = atom({ plugin: 'ec-spec', key: 'theme' } as const, NEON_THEME, {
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

let refreshing: Promise<void> | undefined
let isRefreshAgain = false
let versionRead: Promise<string> | undefined

// ── Keys ────────────────────────────────────────────────────────────────────
// A mod has no key of its own from the prompt: each alt chord borrows an
// engine action that only acts inside one of the engine's own dialogs (usage
// settings, the model picker), bound in ~/.claude/keybindings.json. Only the
// chords that enter CODE and switch tabs are left; every other action lives
// on a bare key once the pane holds the keyboard (CODE).
export const CHORDS = {
  changes: { chord: '5', action: 'settings:periodDay' },
  detail: { chord: '6', action: 'settings:periodWeek' },
  deps: { chord: '7', action: 'settings:sortByTokens' },
  enter: { chord: '9', action: 'modelPicker:increaseEffort' },
} as const

/** `/ec-spec install-keys`: adds the chords to the person's keybindings.json and says what it did. */
const installKeys = async ($: Engine): Promise<string> => {
  const configDir = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = await $.env.get('HOME')

  if (!configDir && !home) {
    return 'Atalhos não instalados: HOME e CLAUDE_CONFIG_DIR não estão definidos.'
  }
  const target = `${configDir || `${home}/.claude`}/keybindings.json`
  const wanted = Object.fromEntries(
    Object.values(CHORDS).map(({ chord, action }) => [`ctrl+x ${chord}`, action]),
  )

  try {
    // Not readText: a file that is there but cannot be read must not be written over.
    const current = (await $.fs.exists(target)) ? await $.fs.read(target) : undefined
    const merged = mergeKeybindings(current, wanted)

    if (merged.kind === 'invalid') {
      return `Atalhos não instalados: ${target} não é um keybindings.json válido. Nada foi gravado.`
    }
    const told = merged.kept.map(
      ({ key, has }) => `${key} já faz ${String(has)}: mantido (o do ec-spec fica sem tecla).`,
    )

    if (merged.text === undefined) {
      return [`Nada a instalar em ${target}.`, ...told].join('\n')
    }
    if (current !== undefined) {
      await $.fs.write(`${target}.bak`, current)
    }
    await $.fs.write(target, merged.text)
    const backup = current === undefined ? '' : ` (cópia anterior em ${target}.bak)`

    return [`Atalhos instalados em ${target}${backup}: ${merged.added.join(', ')}.`, ...told].join('\n')
  } catch (error) {
    return `Atalhos não instalados: ${String(error)}`
  }
}

// ── Skill extension ─────────────────────────────────────────────────────────

const PROPOSE_EXTENSION = `

---

## Extensão do mod spec: INTENT.md e revisão elephant-goldfish

Este fluxo foi estendido. Além dos passos acima:

A. **INTENT.md primeiro.** Logo depois do passo 4 (\`openspec new change\`) e antes de criar qualquer artefato, escreva \`<changeRoot>/INTENT.md\` seguindo a skill \`ec-spec:intent\`: pedido original literal do usuário, problema, objetivo, fora de escopo, critérios de sucesso, premissas e \`depends_on\` (outras changes ativas que precisam vir antes). Releia o INTENT.md antes de cada artefato: proposal, specs, design e tasks existem para servir a ele.

B. **Revisão elephant-goldfish antes do status final.** Quando todos os artefatos do conjunto exigido estiverem prontos (fim do passo 6), rode a skill \`ec-spec:review\` nesta change: agentes goldfish sem contexto questionam a proposta, você responde como elephant, corrige os artefatos e grava \`REVIEW.md\`. Só então mostre o status final (passo 7), dizendo quantas perguntas ficaram abertas.

INTENT.md e REVIEW.md são arquivos de planejamento: escrevê-los respeita a fronteira de planejamento desta skill.
`

const APPLY_EXTENSION = `

---

## Extensão do mod spec

Antes de implementar, leia \`<changeRoot>/INTENT.md\` (se existir) e mantenha a implementação dentro do objetivo e do "fora de escopo" dele. Se \`<changeRoot>/REVIEW.md\` tiver itens abertos (\`- [ ]\`) marcados como bloqueante, mostre-os ao usuário e pergunte se quer resolvê-los com a skill \`ec-spec:review\` antes de seguir. Se o \`depends_on\` do INTENT.md citar changes ainda ativas e incompletas, avise o usuário antes de começar.
`

const UPDATE_EXTENSION = `

---

## Extensão do mod spec

Mantenha \`INTENT.md\` coerente com os artefatos: se a revisão mudar objetivo, escopo ou dependências, atualize o INTENT.md (preservando o "Pedido original") e acrescente o motivo numa rodada nova do \`REVIEW.md\`, no formato da skill \`ec-spec:review\`.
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

/**
 * Why a command gave no answer: `missing` when the executable is not there
 * (the process never started, or the shell's 127), `failed` otherwise; with the first
 * line of what it said, cut to 200 characters.
 */
export const classifyFailure = (ran: Ran): { kind: 'missing' | 'failed'; detail: string } => {
  const said = firstLine(ran.stderr || ran.stdout).slice(0, 200)
  // -1: run() caught a refusal to start the process at all.
  const isMissing = ran.exitCode === 127 || ran.exitCode === -1

  return { kind: isMissing ? 'missing' : 'failed', detail: said || `saiu com ${ran.exitCode}` }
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
 * Opens the file in Helix, as ec-ide does: a herdr pane zoomed over the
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
/**
 * Reads openspec again. A call while one runs asks for one more round and
 * waits for it, so whoever asked sees fresh data when it settles.
 */
const refresh = ($: Engine): Promise<void> => {
  if (refreshing !== undefined) {
    isRefreshAgain = true

    return refreshing
  }
  refreshing = (async () => {
    do {
      isRefreshAgain = false
      await refreshOnce($)
    } while (isRefreshAgain)
  })().finally(() => {
    refreshing = undefined
  })

  return refreshing
}

const refreshOnce = async ($: Engine): Promise<void> => {
  try {
    const cwd = await $.session.cwd()
    const ranList = await run($, ['openspec', 'list', '--json'], cwd)
    const listed = parseJson(ranList.stdout) as
      | { changes?: Listed[]; root?: { path?: string } | null }
      | undefined
    const fresh: Project = { ...EMPTY_PROJECT }

    if (listed === undefined) {
      const told = classifyFailure(ranList)
      fresh.errorKind = told.kind
      fresh.error = told.detail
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


const openPane = async ($: Engine, isFocusAsked = false) => {
  await $.ui.open({
    id: PANE,
    title: TITLE,
    columns: 46,
    backgroundColor: 'transparent',
    ...(isFocusAsked ? { focus: true as const } : {}),
  })
  await update($, closedAtom, () => false)
}

/** A tab chord from a hidden dock tab: brings the pane forward on that tab, in CODE (only a focused open shows a hidden tab). */
const showTab = async ($: Engine, tab: Tab): Promise<void> => {
  await patch($, { tab })
  await openPane($, true)
  await syncMode($)
}

/**
 * Collapses the pane: closes the dock (the conversation takes the whole width)
 * and leaves the way back in one row above the prompt. Tab, cursor and filter stay in
 * the view, so the pane comes back as it was.
 */
const closePane = async ($: Engine): Promise<void> => {
  await $.ui.close({ id: PANE }).catch(() => undefined)
  await update($, closedAtom, () => true)
  await syncMode($)
}

const focusField = async ($: Engine, key: string): Promise<void> => {
  insertField = FIELDS.has(key) ? key : ''
  await openPane($, true)

  try {
    await $.ui.focus({ requestId: PANE, key })
  } catch {
    // A surface without a focus ring: the field is still a click away.
  }
  await syncMode($)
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
  status === 'done' ? TONE.ok : status === 'ready' ? TONE.warn : status === 'skipped' ? TONE.dim : TONE.bad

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

// ── Mode (NORMAL / CODE / INSERT) ───────────────────────────────────────────
// The fields whose ring means INSERT: keys go to the field, not the map.
const FIELDS = new Set(['new-change', 'filter', 'edit-file'])
// The field this pane last put the ring on; '' when the ring is on a button.
// A plugin's own `$.ui.focus` raises no `ui.focus` hook, so it is kept here.
let insertField = ''
// How often the pane's focus is looked at: esc raises no event to hear.
const MODE_POLL_MS = 1000
// Whether the last drawing had the keyboard: leaving CODE is the change from true.
let wasFocused = false
let modeNow: ModeName = 'normal'
let modePath: string | undefined

/** Publishes the mode where project-glance reads it (ui-kit, decision 5). */
const writeMode = async ($: Engine): Promise<void> => {
  try {
    modePath ??= `${modeDir(await $.env.get('XDG_RUNTIME_DIR'), await $.session.id())}/${PLUGIN}.mode`
    await $.fs.write(modePath, modeText(modeNow, await $.clock.now()))
  } catch {
    // No session id or no folder: the chip in the band just doesn't show.
  }
}

/**
 * Reads whether the pane holds the keyboard ($.ui.panes) and records the
 * mode. Leaving CODE drops a pending second press, the help and an open
 * filter field; coming back to an open quick edit lands in its field.
 */
const syncMode = async ($: Engine): Promise<void> => {
  const panes = await $.ui.panes().catch(() => [])
  const isFocused = panes.some(pane => pane.id === PANE && pane.isFocused)
  const chosen = await read($, view)

  if (isFocused && !wasFocused && chosen.editing) {
    insertField = 'edit-file'
  }
  if (!isFocused) {
    insertField = ''
  }
  if (wasFocused && !isFocused && (chosen.armed !== '' || chosen.help || chosen.isFiltering)) {
    await update($, view, now => ({ ...now, armed: '', help: false, isFiltering: false }))
  }
  wasFocused = isFocused
  await setMode($, !isFocused ? 'normal' : insertField !== '' ? 'insert' : 'code')
}

const setMode = async ($: Engine, mode: ModeName): Promise<void> => {
  if (mode === modeNow) {
    return
  }
  modeNow = mode
  await update($, modeAtom, () => mode)
  await writeMode($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'ec-spec',
      description: 'Abre ou fecha o painel do OpenSpec (changes, tarefas, dependências)',
      argumentHint: '[install-keys]',
    })

    // Desktop and mobile paint the look; the terminal gets the theme's colors
    // from the pane and the status line.
    await followTheme($, true)
    $.clock.every(THEME_MS, () => void followTheme($))
    await patch($, { busy: '', armed: '', help: false, isFiltering: false })
    // A new session (or a reload) starts in NORMAL; out of it, the file is
    // renewed so a pane that died stops counting after a minute.
    insertField = ''
    modeNow = 'normal'
    await update($, modeAtom, () => 'normal' as ModeName)
    await writeMode($)
    $.clock.every(MODE_POLL_MS, () => void syncMode($))
    $.clock.every(MODE_BEAT_MS, () => {
      if (modeNow !== 'normal') {
        void writeMode($)
      }
    })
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

  on('session.end', async ($, e, next) => {
    // The API has no remove: NORMAL in the file reads as no chip.
    modeNow = 'normal'
    await writeMode($)

    return next(e)
  }).catch(($, e, next) => next(e))

  // The person moving the ring (Tab, a click) into a field or out of it.
  on('ui.focus', async ($, e, next) => {
    const moved = await next(e)

    if (e.component === 'Pane' && e.requestId === PANE) {
      insertField = e.element !== undefined && FIELDS.has(e.element) ? e.element : ''
      await syncMode($)
    }

    return moved
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'ec-spec' }, async ($, e) => {
    if (e.args.trim() === 'install-keys') {
      return { text: await installKeys($) }
    }
    const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)

    if (isOpen) {
      await closePane($)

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

  // The band carries the chord that enters the pane when the pane cannot:
  // collapsed ([-] or -), one row with the way back; open, an unseen Button.
  // The status line takes no Button, and a closed or hidden pane draws none.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.plugin !== PLUGIN || e.props.hasSurvey) {
      return next(e)
    }
    const { Box, Text, Button } = $.ui.resolve(e)

    // Open but on a hidden tab of the dock, the pane draws no Button: this
    // unseen one keeps its chord alive. A drawn pane's Button wins over it.
    if (!(await read($, closedAtom))) {
      return (
        <Box width={0} height={0} overflow="hidden">
          <Button key="enter-hidden" plain action={CHORDS.enter.action} onPress={() => openPane($, true)}>
            <Text> </Text>
          </Button>
          {([['changes', CHORDS.changes.action], ['detail', CHORDS.detail.action], ['deps', CHORDS.deps.action]] as const).map(([tab, action]) => (
            <Button key={`tab-hidden-${tab}`} plain action={action} onPress={() => showTab($, tab)}>
              <Text> </Text>
            </Button>
          ))}
        </Box>
      )
    }

    return (
      <Box flexDirection="row" height={1} overflow="hidden">
        <Button key="reopen" plain action={CHORDS.enter.action} onPress={() => openPane($, true)}>
          <Text color={TONE.dim}>── </Text>
          <Text color={TONE.brand}>{TITLE} </Text>
          <Text color={TONE.dim}>[+] </Text>
          <Text color={TONE.brand}>ctrl+x {CHORDS.enter.chord}</Text>
          <Text color={TONE.dim}> abre</Text>
        </Button>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const state = await read($, project)
    const now = await read($, activity)
    const mode = await read($, modeAtom)
    const beneath = await next(e)
    const hasChanges = state.isProject && state.changes.length > 0

    if (!hasChanges && mode === 'normal') {
      return beneath
    }
    const running = state.changes.find(change => isRunning(change.name, now))
    const open = state.changes.reduce((sum, change) => sum + change.review.open, 0)
    const modeChip = mode === 'normal' ? undefined : chip(modeLabel(PLUGIN, mode))

    return (
      <Box flexDirection="column">
        {beneath}
        <Box flexDirection="row" gap={1}>
          {modeChip !== undefined && (
            <Text key="status-mode" color={modeChip.color} backgroundColor={modeChip.backgroundColor} bold>
              {modeChip.text}
            </Text>
          )}
          {hasChanges && (
            <Text color={TONE.brand} bold>
              {ICON.logo} spec
            </Text>
          )}
          {hasChanges && (
            <Text color={TONE.dim}>
              {state.changes.length} change{state.changes.length === 1 ? '' : 's'}
            </Text>
          )}
          {running !== undefined && (
            <Text color={TONE.ok}>
              {ICON.dot} {running.name} {running.completedTasks}/{running.totalTasks}
            </Text>
          )}
          {open > 0 && (
            <Text color={TONE.note}>
              {ICON.review} {open} aberta{open === 1 ? '' : 's'}
            </Text>
          )}
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input, Progress, Markdown } = $.ui.resolve(e)
    const chosen = await read($, view)
    const shown = await read($, doc)
    const state = await read($, project)
    const now = await read($, activity)
    const version = await readVersion($)
    const width = Math.max(24, e.props.bodyColumns)
    const paneRows = e.props.placement === 'inline' ? 24 : e.props.scroll.bodyRows

    // ── Mode ──
    // CODE while the pane holds the keyboard, INSERT while a field of it does.
    // Drawing only reads: syncMode records it, from the clock and the pane's own moves.
    const isFocused = e.props.isFocused === true
    // Read so that a move into or out of a field (syncMode) draws again.
    await read($, modeAtom)
    const mode: ModeName = !isFocused ? 'normal' : insertField !== '' ? 'insert' : 'code'
    // In a field, letters belong to it: no key of the map is armed.
    // Keys are armed only in CODE: in NORMAL the prompt has the keyboard, and in
    // a field (INSERT) letters belong to it. An armed Button gets the engine's
    // `<key>: ` drawn before it, so its own text leaves the key out.
    const hk = (key: string | undefined) => (mode === 'code' ? key : undefined)

    // Running first, then the most recently touched.
    const changes = [...state.changes].sort((a, b) =>
      isRunning(a.name, now) !== isRunning(b.name, now)
        ? isRunning(a.name, now)
          ? -1
          : 1
        : b.lastModified.localeCompare(a.lastModified),
    )
    const needle = chosen.filter.trim().toLowerCase()
    const isFiltered = chosen.tab === 'changes' && needle !== ''
    const visible = isFiltered ? changes.filter(change => change.name.toLowerCase().includes(needle)) : changes
    // A filtered-out selection gives way to the first visible change.
    const current = visible.find(change => change.name === chosen.selected) ?? visible[0]

    // Moving away from a quick edit would drop what was typed.
    const isEditLocked = (): boolean => {
      if (!chosen.editing) {
        return false
      }
      $.ui.toast(`${ICON.warn} grave ou cancele a edição antes`)

      return true
    }

    const enter = async () => {
      await openPane($, true)
      await syncMode($)
    }
    const setTab = async (tab: Tab) => {
      if (isEditLocked()) {
        return
      }
      // The chord (ctrl+x <digit>) of the tab on show enters CODE; of a hidden tab, switches and keeps the mode.
      if (chosen.tab === tab && !isFocused) {
        await enter()
      }
      await patch(
        $,
        chosen.tab === tab ? { armed: '' } : { tab, armed: '', cursor: '', filter: '', isFiltering: false, help: false },
      )
    }

    const apply = async () => {
      if (current === undefined) {
        return
      }
      const blockers = blockersOf(current, state)

      if (blockers.length > 0 && chosen.armed !== `apply:${current.name}`) {
        await patch($, { armed: `apply:${current.name}` })
        $.ui.toast(`${ICON.lock} depende de ${blockers.join(', ')}: x de novo executa mesmo assim`)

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
        `Use a skill ec-spec:review para fazer a revisão elephant-goldfish da change "${current.name}".`,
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
    const isArmed = (what: 'apply' | 'archive') => current !== undefined && chosen.armed === `${what}:${current.name}`

    // ── Files tab ──
    const openFile = async (file: string) => {
      if (current === undefined || isEditLocked()) {
        return
      }
      if (file !== '' && !(await loadDoc($, current, file))) {
        await patch($, { tab: 'files', file: '' })

        return
      }
      await patch($, { tab: 'files', file, armed: '', cursor: '' })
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
    const isOpen =
      current !== undefined &&
      chosen.file !== '' &&
      current.files.includes(chosen.file) &&
      shown.change === current.name &&
      shown.file === chosen.file
    const isLong = shown.text.length > MAX_DOC_CHARS

    // Back on a button of the pane: the keys are the map's again (CODE).
    const backToCode = async (key: string) => {
      insertField = ''
      await $.ui.focus({ requestId: PANE, key }).catch(() => undefined)
      await syncMode($)
    }
    const stopEdit = async () => {
      await patch($, { editing: false, editConflict: false, editBase: '', draft: '' })
      if (insertField === 'edit-file') {
        await backToCode('file-back')
      }
    }
    const startEdit = async () => {
      if (current === undefined || !(await loadDoc($, current, chosen.file))) {
        return
      }
      const fresh = await read($, doc)
      typing = forField(fresh.text)
      await patch($, { editing: true, editBase: fresh.hash, editConflict: false, draft: typing })
      await focusField($, 'edit-file')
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

    const newChange = () => {
      if (!isEditLocked()) {
        void focusField($, 'new-change')
      }
    }
    const propose = async (typed: string) => {
      const text = typed.trim()

      if (text === '') {
        return
      }
      await backToCode('new-focus')
      await ask($, `Use a skill openspec-propose para propor uma nova change: ${text}`, 'proposta enviada')
    }

    // ── Filter (Changes) ──
    const openFilter = async () => {
      await patch($, { isFiltering: true })
      await focusField($, 'filter')
    }
    const applyFilter = async (typed: string) => {
      const filter = typed.trim()
      const first = filter === '' ? undefined : changes.find(change => change.name.toLowerCase().includes(filter.toLowerCase()))
      await patch($, { filter, isFiltering: false })
      await backToCode(first === undefined ? 'refresh' : `change:${first.name}`)
    }

    // ── Cursor ──
    // Each tab's actionable rows, in order: `j`/`k`/`g` walk them, `l` presses one.
    type Row = { key: string; press: () => unknown }
    const rows: Row[] = []
    const showHelp = chosen.help && isFocused

    if (state.isProject && !showHelp && current !== undefined) {
      if (chosen.tab === 'changes') {
        for (const change of visible) {
          rows.push({
            key: `change:${change.name}`,
            press: async () => {
              if (isEditLocked()) {
                return
              }
              await patch($, {
                selected: change.name,
                tab: 'detail',
                armed: '',
                cursor: '',
                filter: '',
                isFiltering: false,
                file: change.name === current.name ? chosen.file : '',
              })
            },
          })
        }
      } else if (chosen.tab === 'detail') {
        for (const id of ['intent', ...current.artifacts.map(artifact => artifact.id), 'review']) {
          if (filesOf(current, id).length > 0) {
            rows.push({ key: `artifact:${id}`, press: () => openArtifact(id) })
          }
        }
      } else if (chosen.tab === 'files' && !isOpen) {
        for (const file of current.files) {
          rows.push({ key: `file:${file}`, press: () => openFile(file) })
        }
      }
    }
    const cursorKey =
      chosen.tab === 'changes'
        ? current === undefined
          ? ''
          : `change:${current.name}`
        : rows.some(row => row.key === chosen.cursor)
          ? chosen.cursor
          : (rows[0]?.key ?? '')
    const cursorAt = rows.findIndex(row => row.key === cursorKey)
    const moveTo = async (at: number) => {
      const row = rows[at]

      if (row === undefined || isEditLocked()) {
        return
      }
      await patch(
        $,
        chosen.tab === 'changes'
          ? { selected: row.key.slice('change:'.length), armed: '', file: '' }
          : { cursor: row.key, armed: '' },
      )
      await $.ui.scroll({ to: { key: row.key }, in: PANE }).catch(() => undefined)
    }
    const move = (by: 1 | -1) => moveTo((Math.max(0, cursorAt) + by + rows.length) % rows.length)
    const topOrEnd = () => moveTo(cursorAt === 0 ? rows.length - 1 : 0)
    const pressRow = () => rows[cursorAt]?.press()
    // The cursor's mark: only while the keys are the pane's, beside the row it is on.
    const mark = (key: string) =>
      isFocused && key === cursorKey ? (
        <Text color={TONE.brand} bold>
          {'❯ '}
        </Text>
      ) : (
        '  '
      )

    // ── Keymap ──
    // One table: the legend draws the entries valid here (the tab's first),
    // the help draws them all, and the legend's Buttons hold the hotkeys.
    type KeyDef = {
      id: string
      hotkey: string
      label: string
      group: 'comum' | 'aba'
      /** Belongs to the tab on show (help lists it). */
      inTab: boolean
      /** Acts now, on this tab and row (legend draws it, hotkey armed). */
      when: boolean
      press: () => unknown
    }
    const tab = chosen.tab
    const hasCurrent = state.isProject && current !== undefined
    const onChange = hasCurrent && (tab === 'changes' || tab === 'detail')
    const isFileOpen = tab === 'files' && isOpen
    const canEdit = isFileOpen && !isLong && !chosen.editing
    const KEYMAP: KeyDef[] = [
      { id: 'apply', hotkey: 'x', label: isArmed('apply') ? 'executar? x de novo' : 'executar', group: 'aba', inTab: tab === 'changes' || tab === 'detail', when: onChange, press: apply },
      { id: 'review', hotkey: 'v', label: 'revisar', group: 'aba', inTab: tab === 'changes' || tab === 'detail', when: onChange, press: review },
      { id: 'validate', hotkey: 'y', label: 'validar', group: 'aba', inTab: tab === 'changes' || tab === 'detail', when: onChange, press: validate },
      { id: 'archive', hotkey: 'z', label: isArmed('archive') ? 'arquivar? z de novo' : 'arquivar', group: 'aba', inTab: tab === 'changes', when: hasCurrent && tab === 'changes', press: archive },
      { id: 'reconcile', hotkey: 's', label: `reconciliar (${pending.length})`, group: 'aba', inTab: tab !== 'deps', when: hasCurrent && tab !== 'deps' && pending.length > 0, press: reconcile },
      { id: 'filter', hotkey: 'f', label: 'filtro', group: 'aba', inTab: tab === 'changes', when: state.isProject && tab === 'changes' && state.changes.length > 0, press: openFilter },
      { id: 'create', hotkey: 'n', label: 'nova change', group: 'aba', inTab: tab === 'changes' || tab === 'detail', when: state.isProject && (tab === 'changes' || tab === 'detail'), press: newChange },
      { id: 'insert', hotkey: 'i', label: tab === 'files' ? 'editar aqui' : 'campo', group: 'aba', inTab: tab === 'changes' || tab === 'files', when: (state.isProject && tab === 'changes') || canEdit, press: tab === 'files' ? startEdit : newChange },
      { id: 'helix', hotkey: 'e', label: 'helix', group: 'aba', inTab: tab === 'files', when: isFileOpen && !chosen.editing, press: helix },
      { id: 'down', hotkey: 'j', label: 'desce', group: 'comum', inTab: true, when: rows.length > 0, press: () => move(1) },
      { id: 'up', hotkey: 'k', label: 'sobe', group: 'comum', inTab: true, when: rows.length > 0, press: () => move(-1) },
      { id: 'open', hotkey: 'l', label: 'abre', group: 'comum', inTab: true, when: rows.length > 0, press: pressRow },
      { id: 'back', hotkey: 'h', label: 'volta', group: 'comum', inTab: tab === 'files', when: isFileOpen, press: () => openFile('') },
      { id: 'ends', hotkey: 'g', label: 'topo/fim', group: 'comum', inTab: true, when: rows.length > 1, press: topOrEnd },
    ]

    const TABS: readonly (readonly [Tab, string, { chord: string; action: string } | undefined])[] = [
      ['changes', 'Changes', CHORDS.changes],
      ['detail', 'Detalhe', CHORDS.detail],
      ['files', 'Arquivos', undefined],
      ['deps', 'Deps', CHORDS.deps],
    ]

    // ── Header: one rule, the mode chip and refresh ──
    const modeChip = mode === 'normal' ? undefined : chip(mode.toUpperCase())
    const head = rule(TITLE, version, width, 2 + (hk('r') === undefined ? 0 : 3) + 4 + (modeChip === undefined ? 0 : modeChip.text.length + 1))
    const segText = (seg: Seg, key?: string) => (
      <Text key={key} color={seg.color} backgroundColor={seg.backgroundColor} bold={seg.bold === true}>
        {seg.text}
      </Text>
    )
    // A tab's number is the engine's `1: ` once armed (CODE), its own text otherwise.
    const tabSeg = (position: number, label: string, isActive: boolean): Seg => {
      const seg = tabLabel(position, label, isActive)

      return hk(String(position)) === undefined ? seg : { ...seg, text: seg.text.replace(`${position} `, '') }
    }
    const header = (
      <Box flexDirection="column">
        <Box key="header" flexDirection="row" height={1} overflow="hidden">
          <Button key="brand" plain action={CHORDS.enter.action} onPress={enter}>
            <Text wrap="truncate-end">{head.slice(0, -1).map(seg => segText(seg))}</Text>
          </Button>
          {/* The rule gives way first: the chip and refresh stay at the right edge. */}
          <Box flexGrow={1} flexShrink={1} overflow="hidden">
            <Text wrap="clip">{segText(head[head.length - 1] ?? { text: '' })}</Text>
          </Box>
          <Box flexShrink={0} flexDirection="row">
            {modeChip !== undefined && <Text> </Text>}
            {modeChip !== undefined && segText(modeChip, 'mode-chip')}
            <Text> </Text>
            <Button key="refresh" plain hotkey={hk('r')} onPress={() => refresh($)}>
              <Text color={TONE.brand}>{ICON.refresh}</Text>
            </Button>
            <Text> </Text>
            <Button key="collapse" plain onPress={() => closePane($)}>
              <Text color={TONE.dim}>[-]</Text>
            </Button>
          </Box>
        </Box>
        <Box key="tabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
          {TABS.map(([one, label, chord], index) => (
            <Button key={`tab-${one}`} plain hotkey={hk(String(index + 1))} action={chord?.action} onPress={() => setTab(one)}>
              {segText(tabSeg(index + 1, label, tab === one))}
            </Button>
          ))}
        </Box>
        {chosen.busy !== '' && (
          <Text color={TONE.warn}>
            {ICON.spin} {chosen.busy}
          </Text>
        )}
      </Box>
    )

    const empty = (words: string, key?: string, label?: string) => (
      <Box flexDirection="column">
        <Text color={TONE.dim} italic>
          {words}
        </Text>
        {key !== undefined && (
          <Text>
            <Text color={TONE.brand}>{key}</Text>
            <Text color={TONE.dim}> {label}</Text>
          </Text>
        )}
      </Box>
    )

    const reviewChip = (change: Change) =>
      !change.review.exists ? (
        <Text color={TONE.dim}> {ICON.review}–</Text>
      ) : change.review.open > 0 ? (
        <Text color={TONE.note} bold>
          {' '}
          {ICON.review}
          {change.review.open}
        </Text>
      ) : (
        <Text color={TONE.ok}> {ICON.review}{ICON.check}</Text>
      )

    const chips = (change: Change) => (
      <Text>
        <Text color={change.hasIntent ? TONE.ok : TONE.bad}>I</Text>
        {change.artifacts.map(artifact => (
          <Text color={artifactColor(artifact.status)}>{(artifact.id[0] ?? '?').toUpperCase()}</Text>
        ))}
      </Text>
    )

    const reconcileButton =
      pending.length > 0 ? (
        <Button key="act-reconcile" plain onPress={reconcile}>
          <Text color={TONE.note} bold>
            {ICON.sync} reconciliar ({pending.length})
          </Text>
        </Button>
      ) : undefined

    const actions = (
      <Box flexDirection="row" columnGap={2} flexWrap="wrap" marginTop={1}>
        <Button key="act-apply" plain onPress={apply}>
          <Text color={TONE.onBrand} backgroundColor={isArmed('apply') ? TONE.warn : TONE.ok} bold>
            {` ${ICON.play} ${isArmed('apply') ? 'executar? x de novo' : 'executar'} `}
          </Text>
        </Button>
        <Button key="act-review" plain onPress={review}>
          <Text color={TONE.note} bold>
            {ICON.review} revisar
          </Text>
        </Button>
        <Button key="act-validate" plain onPress={validate}>
          <Text color={TONE.fg}>{ICON.valid} validar</Text>
        </Button>
        <Button key="act-archive" plain onPress={archive}>
          <Text color={isArmed('archive') ? TONE.warn : TONE.dim} bold={isArmed('archive')}>
            {ICON.archive} {isArmed('archive') ? 'arquivar? z de novo' : 'arquivar'}
          </Text>
        </Button>
      </Box>
    )

    // What failed, the likely cause, and what to do about it.
    const notProject = (
      <Box key="not-project" flexDirection="column">
        {state.errorKind === 'missing' ? (
          <Box flexDirection="column">
            <Text color={TONE.bad} bold>
              {ICON.warn} CLI `openspec` não encontrado
            </Text>
            <Text color={TONE.dim} wrap="wrap">
              instale com `npm i -g @fission-ai/openspec` ou confira o PATH
            </Text>
          </Box>
        ) : state.errorKind === 'failed' ? (
          <Box flexDirection="column">
            <Text color={TONE.bad} bold>
              {ICON.warn} `openspec list` falhou
            </Text>
            <Text color={TONE.fg} wrap="wrap">
              {state.error}
            </Text>
            <Text color={TONE.dim} wrap="wrap">
              confira a instalação do CLI e tecle r para tentar de novo
            </Text>
          </Box>
        ) : (
          <Box flexDirection="column">
            <Text color={TONE.fg}>esta pasta não usa OpenSpec</Text>
            <Text color={TONE.dim} wrap="wrap">
              rode `openspec init` para começar
            </Text>
          </Box>
        )}
      </Box>
    )

    const filterLine =
      tab !== 'changes' ? undefined : chosen.isFiltering ? (
        <Input
          key="filter"
          value={chosen.filter}
          placeholder="filtrar changes pelo nome"
          submitLabel="filtrar"
          onInput={value => {
            void patch($, { filter: value })
          }}
          onSubmit={value => {
            void applyFilter(value)
          }}
        />
      ) : needle !== '' ? (
        <Box key="filter-line" flexDirection="row">
          <Text color={TONE.dim}>filtro: </Text>
          <Text color={TONE.brand}>{chosen.filter} </Text>
          <Button key="filter-clear" plain onPress={() => patch($, { filter: '' })}>
            <Text color={TONE.dim}>×</Text>
          </Button>
        </Box>
      ) : undefined

    const changesTab = () => (
      <Box flexDirection="column">
        {filterLine}
        {changes.length === 0 && empty('Nenhuma change ativa.', 'n', 'nova change')}
        {changes.length > 0 && visible.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
        {visible.map(change => {
          const running = isRunning(change.name, now)
          const blockers = blockersOf(change, state)
          const row = rows.find(one => one.key === `change:${change.name}`)

          return (
            <Box key={`row:${change.name}`} flexDirection="column" marginBottom={1}>
              <Button key={`change:${change.name}`} plain onPress={() => row?.press()}>
                {change.name === current?.name ? (
                  <Text color={TONE.brand} bold>
                    {'❯ '}
                  </Text>
                ) : (
                  '  '
                )}
                <Text color={running ? TONE.ok : TONE.fg} bold>
                  {change.name}
                </Text>
                {running ? <Text color={TONE.ok}> {ICON.dot}</Text> : ''}
                {blockers.length > 0 ? <Text color={TONE.bad}> {ICON.lock}</Text> : ''}
              </Button>
              <Box flexDirection="row" columnGap={1} marginLeft={2}>
                <Text color={change.totalTasks > 0 && change.completedTasks === change.totalTasks ? TONE.ok : TONE.warn}>
                  {bar(change.completedTasks, change.totalTasks)}
                </Text>
                <Text color={TONE.dim}>
                  {change.completedTasks}/{change.totalTasks}
                </Text>
                {chips(change)}
                {reviewChip(change)}
              </Box>
              {running && (
                <Text color={TONE.ok} wrap="truncate-end">
                  {'  '}
                  {ICON.bolt} {now.what}
                </Text>
              )}
            </Box>
          )
        })}
        {current !== undefined && actions}
        <Text color={TONE.dim} wrap="clip">
          {'─'.repeat(width)}
        </Text>
        <Button key="new-focus" plain onPress={newChange}>
          <Text color={TONE.brand}>{ICON.plus} nova change (INTENT.md + proposta)</Text>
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
          {mark(`artifact:${id}`)}
          {row}
        </Button>
      ) : (
        <Box flexDirection="row">
          {'  '}
          {row}
        </Box>
      )

    const filesTab = () => {
      if (current === undefined) {
        return empty('Nenhuma change ativa.', 'n', 'nova change')
      }
      if (!isOpen) {
        return (
          <Box flexDirection="column">
            <Text color={TONE.brand} bold wrap="truncate-end">
              {ICON.changes} {current.name}
            </Text>
            {current.files.length === 0 && empty('Nenhum arquivo de planejamento.')}
            {current.files.map(file => (
              <Button key={`file:${file}`} plain onPress={() => openFile(file)}>
                {mark(`file:${file}`)}
                <Text color={file === 'INTENT.md' ? TONE.note : TONE.fg} wrap="truncate-end">
                  {ICON.file} {fileLabel(file)}
                </Text>
              </Button>
            ))}
            {reconcileButton}
          </Box>
        )
      }
      // Markdown takes tab and newline as its only control characters.
      const body = forField(isLong ? shown.text.slice(0, MAX_DOC_CHARS) : shown.text).replace(
        /[\u0000-\u0008\u000b-\u001f\u007f]/g,
        '',
      )
      const editor = (
        <Box flexDirection="column">
          {shown.hash !== chosen.editBase && (
            <Text key="edit-stale" color={TONE.warn} wrap="wrap">
              {ICON.warn} o arquivo mudou no disco desde que a edição começou
            </Text>
          )}
          <Input
            key="edit-file"
            rows={Math.max(6, paneRows - 12)}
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
                <Text color={TONE.bad} bold>
                  sobrescrever
                </Text>
              </Button>
            )}
            {chosen.editConflict && (
              <Button key="edit-reload" plain onPress={reload}>
                <Text color={TONE.fg}>recarregar</Text>
              </Button>
            )}
            <Button key="edit-cancel" plain onPress={stopEdit}>
              <Text color={TONE.dim}>cancelar</Text>
            </Button>
          </Box>
        </Box>
      )

      return (
        <Box flexDirection="column">
          <Box flexDirection="row" columnGap={2}>
            <Button key="file-back" plain onPress={() => openFile('')}>
              <Text color={TONE.dim}>{ICON.back} voltar</Text>
            </Button>
            <Text key="file-name" color={TONE.brand} bold wrap="truncate-end">
              {ICON.file} {fileLabel(chosen.file)}
            </Text>
          </Box>
          {chosen.editing ? (
            editor
          ) : (
            <Box flexDirection="column">
              <Box flexDirection="row" columnGap={2} flexWrap="wrap">
                <Button key="act-helix" plain onPress={helix}>
                  <Text color={TONE.brand} bold>
                    {ICON.edit} helix
                  </Text>
                </Button>
                {!isLong && (
                  <Button key="act-edit" plain onPress={startEdit}>
                    <Text color={TONE.fg}>{ICON.edit} editar aqui</Text>
                  </Button>
                )}
                {reconcileButton}
              </Box>
              {isLong && (
                <Text key="file-long" color={TONE.warn} wrap="wrap">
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

    const section = (title: string) => (
      <Box marginTop={1}>
        <Text color={TONE.dim} bold>
          {title}
        </Text>
      </Box>
    )

    const detailTab = () => {
      if (current === undefined) {
        return empty('Nenhuma change ativa.', 'n', 'nova change')
      }
      const blockers = blockersOf(current, state)
      const done = current.totalTasks > 0 && current.completedTasks === current.totalTasks
      // The tasks, a finished section folded into its heading.
      const taskRows: { key: string; text: string; color: string; bold?: boolean }[] = []
      const sections: { heading: Task | undefined; items: Task[] }[] = []

      for (const task of current.tasks) {
        if (task.isHeading || sections.length === 0) {
          sections.push({ heading: task.isHeading ? task : undefined, items: [] })
        }
        if (!task.isHeading) {
          sections[sections.length - 1]?.items.push(task)
        }
      }
      for (const [index, part] of sections.entries()) {
        const finished = part.items.filter(item => item.isDone).length
        const isFinished = part.items.length > 0 && finished === part.items.length

        if (part.heading !== undefined) {
          taskRows.push({
            key: `h${index}`,
            text: `${isFinished ? ICON.check : ICON.dot} ${part.heading.text}  ${finished}/${part.items.length}`,
            color: isFinished ? TONE.ok : TONE.fg,
            bold: !isFinished,
          })
        }
        if (!isFinished) {
          for (const [at, item] of part.items.entries()) {
            taskRows.push({
              key: `t${index}.${at}`,
              text: `  ${item.isDone ? ICON.check : ICON.open} ${item.text}`,
              color: item.isDone ? TONE.dim : TONE.fg,
            })
          }
        }
      }

      return (
        <Box flexDirection="column">
          <Text color={isRunning(current.name, now) ? TONE.ok : TONE.brand} bold wrap="truncate-end">
            {ICON.changes} {current.name}
          </Text>
          <Text color={TONE.dim} wrap="truncate-end">
            {current.schema} · {current.status}
            {isRunning(current.name, now) ? ` · ${ICON.dot} ${now.what}` : ''}
          </Text>
          {current.hasIntent ? (
            <Text key="intent-line" color={TONE.fg} wrap="wrap">
              {ICON.intent} {current.intent || 'INTENT.md sem objetivo'}
            </Text>
          ) : (
            <Text color={TONE.bad}>{ICON.intent} sem INTENT.md (rode /ec-spec:intent)</Text>
          )}
          {current.dependsOn.length > 0 && (
            <Text color={blockers.length > 0 ? TONE.bad : TONE.link} wrap="wrap">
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

          {section('Artefatos')}
          {artifactRow(
            'intent',
            <Text color={current.hasIntent ? TONE.ok : TONE.bad}>
              {current.hasIntent ? ICON.check : ICON.cross} intent
            </Text>,
          )}
          {current.artifacts.map(artifact =>
            artifactRow(
              artifact.id,
              <Text key={`artifact-line:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
                {artifactMark(artifact.status)} {artifact.id}
                {artifact.requires.length > 0 ? <Text color={TONE.dim}> ⇐ {artifact.requires.join(', ')}</Text> : ''}
              </Text>,
            ),
          )}
          {artifactRow(
            'review',
            <Text color={!current.review.exists ? TONE.dim : current.review.open > 0 ? TONE.note : TONE.ok}>
              {current.review.exists ? (current.review.open > 0 ? ICON.review : ICON.check) : ICON.open} review
              {current.review.exists
                ? ` ${current.review.answered} respondida(s), ${current.review.open} aberta(s)`
                : ' ainda não revisada'}
            </Text>,
          )}
          {current.review.openQuestions.map((question, index) => (
            <Text key={`q${index}`} color={TONE.note} wrap="wrap">
              {'    '}? {question}
            </Text>
          ))}

          {actions}
          {reconcileButton}

          {section(`Tarefas ${done ? ICON.check : ''}`)}
          {taskRows.length === 0 && empty('tasks.md ainda não existe.')}
          {taskRows.slice(0, MAX_TASK_ROWS).map(row => (
            <Text key={row.key} color={row.color} bold={row.bold === true} wrap="truncate-end">
              {row.text}
            </Text>
          ))}
          {taskRows.length > MAX_TASK_ROWS && (
            <Text color={TONE.dim}>… mais {taskRows.length - MAX_TASK_ROWS} linha(s)</Text>
          )}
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
        archived: [ICON.check, TONE.ok, 'arquivada'],
        done: [ICON.check, TONE.link, 'tarefas prontas'],
        pending: [ICON.lock, TONE.warn, 'em andamento'],
        missing: [ICON.cross, TONE.bad, 'não encontrada'],
      }

      return (
        <Box flexDirection="column">
          <Text color={TONE.dim} bold>
            {ICON.link} Entre changes
          </Text>
          {changes.length === 0 && empty('Nenhuma change ativa.', 'n', 'nova change (aba 1)')}
          {changes.map(change => {
            const blocked = blocks(change.name)

            return (
              <Box key={`dep:${change.name}`} flexDirection="column">
                <Text color={blockersOf(change, state).length > 0 ? TONE.bad : TONE.fg} bold wrap="truncate-end">
                  {blockersOf(change, state).length > 0 ? ICON.lock : ICON.dot} {change.name}
                </Text>
                {change.dependsOn.length === 0 && blocked.length === 0 && (
                  <Text color={TONE.dim}>{'   '}sem dependências</Text>
                )}
                {change.dependsOn.map(dep => {
                  const [icon, color, words] = DEP_LOOK[depState(dep, state)]

                  return (
                    <Text key={`${change.name}<${dep}`} color={color} wrap="truncate-end">
                      {'   ⇐ '}
                      {icon} {dep} <Text color={TONE.dim}>({words})</Text>
                    </Text>
                  )
                })}
                {blocked.length > 0 && (
                  <Text color={TONE.link} wrap="truncate-end">
                    {'   ⇒ '}bloqueia {blocked.join(', ')}
                  </Text>
                )}
              </Box>
            )
          })}

          {section(`${ICON.play} Ordem sugerida`)}
          {order.map((name, index) => (
            <Text key={`order:${name}`} color={TONE.fg} wrap="truncate-end">
              {String(index + 1).padStart(2)}. {name}
            </Text>
          ))}
          {cycle.length > 0 && (
            <Text color={TONE.bad} wrap="wrap">
              {ICON.warn} ciclo em depends_on: {cycle.join(' ⇄ ')}
            </Text>
          )}

          {section(`${ICON.warn} Capabilities em comum`)}
          {shared.length === 0 && empty('Nenhuma capability tocada por duas changes.')}
          {shared.map(([capability, names]) => (
            <Text key={`cap:${capability}`} color={TONE.note} wrap="wrap">
              {capability}: <Text color={TONE.fg}>{names.join(', ')}</Text>
            </Text>
          ))}

          {current !== undefined && current.artifacts.length > 0 && (
            <Box flexDirection="column" marginTop={1}>
              <Text color={TONE.dim} bold>
                {ICON.deps} Artefatos de {current.name}
              </Text>
              {current.artifacts.map(artifact => (
                <Text key={`dag:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
                  {artifactMark(artifact.status)} {artifact.id}
                  <Text color={TONE.dim}>
                    {artifact.requires.length > 0 ? ` ⇐ ${artifact.requires.join(' + ')}` : ' (raiz)'}
                  </Text>
                </Text>
              ))}
            </Box>
          )}
        </Box>
      )
    }

    // ── Help (0): every key of the mod, grouped, in place of the body ──
    const helpLine = (key: string, words: string, id: string) => (
      <Text key={id} wrap="truncate-end">
        <Text color={TONE.brand}>{`${key} `.padEnd(8)}</Text>
        <Text color={TONE.fg}>{words}</Text>
      </Text>
    )
    const help = (
      <Box key="help" flexDirection="column">
        <Text key="help-common" color={TONE.dim} bold>
          Comum
        </Text>
        {helpLine('j / k', 'desce / sobe o cursor', 'h-jk')}
        {helpLine('l', 'aciona a linha do cursor', 'h-l')}
        {helpLine('h', 'volta um nível (sai do arquivo aberto)', 'h-h')}
        {helpLine('g', 'alterna entre a primeira e a última linha', 'h-g')}
        {helpLine('1-4', 'Changes · Detalhe · Arquivos · Deps', 'h-tabs')}
        {helpLine('r', 'atualiza', 'h-r')}
        {helpLine('0', 'abre e fecha esta ajuda', 'h-0')}
        {helpLine('-', 'recolhe o painel numa linha acima do prompt', 'h-collapse')}
        {helpLine('esc', 'volta ao prompt (NORMAL)', 'h-esc')}
        <Box marginTop={1}>
          <Text key="help-tab" color={TONE.dim} bold>
            Esta aba
          </Text>
        </Box>
        {KEYMAP.filter(one => one.group === 'aba' && one.inTab).length === 0 && empty('nenhuma tecla própria')}
        {KEYMAP.filter(one => one.group === 'aba' && one.inTab).map(one =>
          helpLine(one.hotkey, one.id === 'reconcile' ? 'reconciliar (com edição pendente)' : one.label, `h-${one.id}`),
        )}
        <Box marginTop={1}>
          <Text key="help-entry" color={TONE.dim} bold>
            Pelo prompt
          </Text>
        </Box>
        {helpLine(`ctrl+x ${CHORDS.enter.chord}`, 'entra no CODE', 'h-enter')}
        {helpLine(
          `ctrl+x ${CHORDS.changes.chord}-${CHORDS.deps.chord}`,
          'Changes · Detalhe · Deps (a aba à mostra entra no CODE)',
          'h-chords',
        )}
      </Box>
    )

    // ── Footer: a rule and one row of keys, cut at the end ──
    const keyText = (key: string, words: string) =>
      hk(key) === undefined ? (
        <Text wrap="truncate-end">
          <Text color={TONE.brand}>{key}</Text>
          <Text color={TONE.dim}> {words}</Text>
        </Text>
      ) : (
        <Text color={TONE.dim} wrap="truncate-end">
          {words}
        </Text>
      )
    const legendEntries = showHelp
      ? []
      : [...KEYMAP.filter(one => one.group === 'aba'), ...KEYMAP.filter(one => one.group === 'comum')].filter(
          one => one.when,
        )
    const footerRows = 2
    // The keys the pane itself arms in CODE: header (r, 1–4), legend, help (0).
    const armedKeys = new Set(['r', '0', '1', '2', '3', '4', ...legendEntries.map(one => one.hotkey)])
    const legend = (
      <Box flexDirection="column">
        <Text color={TONE.dim} wrap="clip">
          {'─'.repeat(width)}
        </Text>
        {/* In CODE every other letter and digit is armed to do nothing: the engine
            gives an unarmed key to the prompt and takes the keyboard back there. */}
        {mode === 'code' && (
          <Box key="traps" width={0} height={0} overflow="hidden">
            {[...'abcdefghijklmnopqrstuvwxyz0123456789']
              .filter(key => !armedKeys.has(key))
              .map(key => (
                <Button key={`trap-${key}`} plain hotkey={key} onPress={() => undefined}>
                  <Text> </Text>
                </Button>
              ))}
          </Box>
        )}
        {mode === 'normal' ? (
          <Box key="keys" flexDirection="row" height={1} overflow="hidden">
            <Button key="key-enter" plain onPress={enter}>
              <Text wrap="truncate-end">
                <Text color={TONE.brand}>ctrl+x {CHORDS.enter.chord}</Text>
                <Text color={TONE.dim}> entrar · </Text>
                <Text color={TONE.brand}>
                  ctrl+x {CHORDS.changes.chord}-{CHORDS.deps.chord}
                </Text>
                <Text color={TONE.dim}> abas</Text>
              </Text>
            </Button>
          </Box>
        ) : (
          <Box key="keys" flexDirection="row" height={1} overflow="hidden">
            {/* A key that does not fit wraps to a hidden row: whole keys or none. */}
            <Box flexDirection="row" flexWrap="wrap" columnGap={2} flexGrow={1} flexShrink={1} height={1} overflow="hidden">
              {legendEntries.map(one => (
                <Button key={`key-${one.id}`} plain hotkey={hk(one.hotkey)} onPress={one.press}>
                  {keyText(one.hotkey, one.label)}
                </Button>
              ))}
              <Button key="key-collapse" plain hotkey={hk('-')} onPress={() => closePane($)}>
                {keyText('-', 'recolher')}
              </Button>
            </Box>
            <Box flexShrink={0} marginLeft={1}>
              <Button key="key-help" plain hotkey={hk('0')} onPress={() => patch($, { help: !chosen.help })}>
                {keyText('0', showHelp ? 'fechar' : 'ajuda')}
              </Button>
            </Box>
          </Box>
        )}
      </Box>
    )

    const body = !state.isProject
      ? notProject
      : showHelp
        ? help
        : tab === 'changes'
          ? changesTab()
          : tab === 'detail'
            ? detailTab()
            : tab === 'files'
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
