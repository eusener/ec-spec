import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

type On = Parameters<TestBody>[1]

// The spawned editor ends on the next turns of the event loop.
const pause = (ms: number) =>
  new Promise<void>(resolve =>
    (globalThis as unknown as { setTimeout: (run: () => void, ms: number) => void }).setTimeout(resolve, ms),
  )

const PANE = {
  plugin: 'ec-spec',
  component: 'Pane',
  requestId: 'ec-spec',
  surface: 'terminal',
  props: {
    title: 'ec-spec',
    isFocused: true,
    bodyColumns: 44,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const ROOT = '/repo'
const CHANGES = `${ROOT}/openspec/changes`
const AUTH = `${CHANGES}/add-auth`
const BILLING = `${CHANGES}/add-billing`

const listOf = (names: string[]) =>
  JSON.stringify({
    changes: names.map((name, at) => ({
      name,
      completedTasks: 0,
      totalTasks: 1,
      lastModified: `2026-11-2${8 - at}T10:00:00Z`,
      status: 'in-progress',
    })),
    root: { path: ROOT, source: 'nearest' },
  })

const statusOf = (names: string[]) =>
  JSON.stringify({
    changes: names.map(name => ({
      changeName: name,
      schemaName: 'spec-driven',
      changeRoot: `${CHANGES}/${name}`,
      isPlanningComplete: false,
      artifacts: [
        { id: 'proposal', status: 'done', requires: [] },
        { id: 'specs', status: 'done', requires: ['proposal'] },
        { id: 'design', status: 'ready', requires: ['proposal'] },
        { id: 'tasks', status: 'blocked', requires: ['specs', 'design'] },
      ],
      artifactPaths: {},
    })),
  })

const startFiles = (): Record<string, string> => ({
  [`${AUTH}/proposal.md`]: '# Proposta\n\nLogin com senha.\n',
  [`${AUTH}/tasks.md`]: '# Tasks\n## 1. Base\n- [ ] 1.1 Tabela\n',
  [`${AUTH}/design.md`]: 'linha a\r\nlinha b\r\n',
  [`${BILLING}/INTENT.md`]: '---\nchange: add-billing\n---\n\n# Intent: Cobrança\n\n## Objetivo\n\nCobrar assinaturas mensais.\n',
  [`${BILLING}/specs/accounts/spec.md`]: '# Spec\n\nContas.\n',
  [`${BILLING}/REVIEW.md`]: '# Revisão elephant-goldfish\n- [x] Qual moeda?\n',
})

type World = {
  files: Record<string, string>
  writes: { path: string; text: string }[]
  toasts: string[]
  submitted: string[]
  ran: string[][]
  spawned: string[][]
  env: Record<string, string>
  answer: (argv: readonly string[]) => { exitCode: number; stdout: string } | undefined
  onSpawn: () => void
}

/** The engine beneath the plugin, in memory: openspec, the files, the processes. */
const world = (on: On, names = ['add-auth', 'add-billing'], isClockMocked = false): World => {
  const w: World = {
    files: startFiles(),
    writes: [],
    toasts: [],
    submitted: [],
    ran: [],
    spawned: [],
    env: {},
    answer: () => undefined,
    onSpawn: () => undefined,
  }
  const children = (path: string) => {
    const prefix = `${path.replace(/\/$/, '')}/`
    const seen = new Map<string, string>()

    for (const key of Object.keys(w.files)) {
      if (key.startsWith(prefix)) {
        const [head = '', ...rest] = key.slice(prefix.length).split('/')
        seen.set(head, rest.length > 0 ? 'dir' : 'file')
      }
    }

    return [...seen].map(([name, kind]) => ({ name, kind, size: 0, mtimeMs: 0, isLink: false }))
  }

  on('command.register', () => ({ value: { command: 'ec-spec' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: {} as never }))
  on('ui.scroll', () => ({}))
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: ROOT }))
  on('fs.exists', (_, e) => ({ value: (e.path in w.files) as never }))
  on('fs.read', (_, e) => ({ value: (w.files[e.path] ?? '') as never }))
  on('fs.list', (_, e) => ({ value: children(e.path) as never }))
  on('fs.write', (_, e) => {
    w.files[e.path] = e.text
    w.writes.push({ path: e.path, text: e.text })

    return { value: undefined as never }
  })
  on('env.get', (_, e) => ({ value: w.env[e.name] as never }))
  on('process.run', (_, e) => {
    const argv = [...e.argv]
    const line = argv.join(' ')
    w.ran.push(argv)
    const told = w.answer(argv)

    if (told !== undefined) {
      return { value: { exitCode: told.exitCode, stdout: told.stdout, stderr: told.exitCode === 0 ? '' : 'falhou' } as never }
    }
    const stdout = line.includes('list --archived')
      ? JSON.stringify({ changes: [] })
      : line.includes('openspec list')
        ? listOf(names)
        : line.includes('status --all')
          ? statusOf(names)
          : ''

    return { value: { exitCode: 0, stdout, stderr: '' } as never }
  })
  on('process.spawn', async function* (_, e) {
    w.spawned.push([...e.argv])
    w.onSpawn()

    return { value: { code: 0, signal: null } }
  })
  on('prompt.submit', (_, e) => {
    w.submitted.push(e.text)

    return { text: e.text }
  })
  on('ui.toast', (_, e) => {
    w.toasts.push(e.text)

    return { value: undefined as never }
  })
  if (!isClockMocked) {
    on('clock.every', () => ({ value: { cancel: () => undefined } as never }))
  }

  return w
}

const fileKeys = async (ui: { findAll: (q: { type: string }) => Promise<{ key: string | undefined }[]> }) =>
  (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => key.startsWith('file:'))

test('the Files tab lists the planning files and reads them', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })

  await ui.press({ key: 'tab-files' })
  expect(await fileKeys(ui)).toEqual(['file:proposal.md', 'file:design.md', 'file:tasks.md'])

  // The change is picked in Changes (j), and Files follows it.
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'tab-files' })
  expect(await fileKeys(ui)).toEqual(['file:INTENT.md', 'file:specs/accounts/spec.md', 'file:REVIEW.md'])

  // Open, then follow the disk.
  await ui.press({ key: 'file:INTENT.md' })
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('Cobrar assinaturas mensais')
  w.files[`${BILLING}/INTENT.md`] = '# Intent\n\n## Objetivo\n\nCobrar por uso.\n'
  await ui.press({ key: 'refresh' })
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('Cobrar por uso')

  // Gone: back to the list, with a word.
  delete w.files[`${BILLING}/INTENT.md`]
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ key: 'file-body' })).toBeUndefined()
  expect(await fileKeys(ui)).toEqual(['file:specs/accounts/spec.md', 'file:REVIEW.md'])
  expect(w.toasts.some(text => text.includes('INTENT.md não existe mais'))).toBe(true)

  // The Detail rows open their file.
  await ui.press({ key: 'tab-detail' })
  await ui.press({ key: 'artifact:review' })
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('Qual moeda')
  await ui.press({ key: 'tab-detail' })
  await ui.press({ key: 'artifact:specs' })
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('Contas')

  // Too long for the pane: cut, and only Helix edits it.
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-up' })
  w.files[`${AUTH}/tasks.md`] = `# Tasks\n${'x'.repeat(120000)}`
  await ui.press({ key: 'tab-files' })
  await ui.press({ key: 'file:tasks.md' })
  expect(await ui.find({ type: 'Text', text: /arquivo grande/ })).toBeDefined()
  expect(await ui.find({ key: 'act-edit' })).toBeUndefined()
  expect(await ui.find({ key: 'act-helix' })).toBeDefined()
  expect(String((await ui.find({ key: 'file-body' }))?.props.text).length).toBe(90000)
  await ui.unmount()
})

test('the Files tab says so when there is no change', async ($, on) => {
  world(on, [])
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'tab-files' })
  expect((await ui.find({ type: 'Text', text: /Nenhuma change ativa/ }))?.text).toBeTruthy()
  expect(await fileKeys(ui)).toEqual([])
  await ui.unmount()
})

test('the quick edit saves, refuses over a newer disk, and asks to reconcile', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'tab-files' })
  await ui.press({ key: 'file:proposal.md' })

  // The field holds the file; moving away is refused while it is open.
  await ui.press({ key: 'act-edit' })
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('# Proposta\n\nLogin com senha.\n')
  // 1 in CODE (tab Changes) and alt+5 (the same Button's action) are refused.
  await ui.press({ key: 'tab-changes' })
  expect(await ui.find({ type: 'Text', text: /proposal\.md/ })).toBeDefined()
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('# Proposta\n\nLogin com senha.\n')
  expect(w.toasts.at(-1)).toContain('grave ou cancele')
  // alt+k (settings:retry) is no longer the pane's: no Button holds it.
  const actions = (await ui.findAll({ type: 'Button' })).map(one => (one.props as { action?: string }).action)
  expect(actions).not.toContain('settings:retry')
  expect(actions).not.toContain('settings:search')

  // Saved: the final break kept, the reading back, reconcile offered.
  await ui.input({ key: 'edit-file', text: '# Proposta\n\nLogin com passkey.' })
  expect(w.writes.at(-1)).toEqual({ path: `${AUTH}/proposal.md`, text: '# Proposta\n\nLogin com passkey.\n' })
  expect(await ui.find({ key: 'edit-file' })).toBeUndefined()
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('passkey')
  expect(await ui.find({ key: 'act-reconcile' })).toBeDefined()

  // The same text: nothing written.
  const written = w.writes.length
  await ui.press({ key: 'act-edit' })
  await ui.input({ key: 'edit-file', text: '# Proposta\n\nLogin com passkey.\n' })
  expect(w.writes.length).toBe(written)

  // Cancel writes nothing.
  await ui.press({ key: 'act-edit' })
  await ui.input({ key: 'edit-file', text: 'rascunho', kind: 'change' })
  await ui.press({ key: 'edit-cancel' })
  expect(w.writes.length).toBe(written)
  expect(await ui.find({ key: 'edit-file' })).toBeUndefined()

  // CRLF stays CRLF.
  await ui.press({ key: 'file-back' })
  await ui.press({ key: 'file:design.md' })
  await ui.press({ key: 'act-edit' })
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('linha a\nlinha b\n')
  await ui.input({ key: 'edit-file', text: 'linha a\nlinha c' })
  expect(w.writes.at(-1)?.text).toBe('linha a\r\nlinha c\r\n')

  // The disk moved on: warned while editing, refused on Enter, typed text kept.
  await ui.press({ key: 'act-edit' })
  w.files[`${AUTH}/design.md`] = 'do Claude\n'
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: /mudou no disco desde/ })).toBeDefined()
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('linha a\nlinha c\n')
  const before = w.writes.length
  await ui.input({ key: 'edit-file', text: 'meu texto' })
  expect(w.writes.length).toBe(before)
  expect(w.files[`${AUTH}/design.md`]).toBe('do Claude\n')
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('meu texto')
  expect(w.toasts.at(-1)).toContain('mudou no disco')

  // Reload takes the disk's text; overwrite writes what was typed.
  await ui.press({ key: 'edit-reload' })
  expect((await ui.find({ key: 'edit-file' }))?.props.value).toBe('do Claude\n')
  expect(w.writes.length).toBe(before)
  w.files[`${AUTH}/design.md`] = 'do Claude de novo\n'
  await ui.input({ key: 'edit-file', text: 'meu texto' })
  await ui.press({ key: 'edit-overwrite' })
  expect(w.files[`${AUTH}/design.md`]).toBe('meu texto\n')

  // Reconcile: per change, each file once.
  await ui.press({ key: 'file-back' })
  await ui.press({ key: 'file:proposal.md' })
  await ui.press({ key: 'act-edit' })
  await ui.input({ key: 'edit-file', text: 'outra proposta' })
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'tab-files' })
  expect(await ui.find({ key: 'act-reconcile' })).toBeUndefined()
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-up' })
  await ui.press({ key: 'tab-detail' })
  const asked = w.submitted.length
  await ui.press({ key: 'act-reconcile' })
  expect(w.submitted.length).toBe(asked + 1)
  const prompt = w.submitted.at(-1) ?? ''
  expect(prompt).toContain('openspec-update-change')
  expect(prompt).toContain('"add-auth"')
  expect(prompt).toContain('editei à mão proposal.md, design.md.')
  expect(await ui.find({ key: 'act-reconcile' })).toBeUndefined()
  await ui.unmount()
})

test('helix opens in a terminal outside herdr and marks reconcile only on a change', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'tab-files' })
  await ui.press({ key: 'file:proposal.md' })

  // No hx: a word, and nothing opened.
  w.answer = argv => (argv.join(' ').includes('command -v hx') ? { exitCode: 1, stdout: '' } : undefined)
  await ui.press({ key: 'act-helix' })
  expect(w.toasts.at(-1)).toContain('não encontrado')
  expect(w.spawned).toEqual([])

  // Closed unchanged: no reconcile.
  w.answer = () => undefined
  await ui.press({ key: 'act-helix' })
  await pause(20)
  expect(w.spawned).toEqual([['xdg-terminal-exec', 'hx', `${AUTH}/proposal.md`]])
  expect(await ui.find({ key: 'act-reconcile' })).toBeUndefined()

  // Closed changed: reconcile, and the new text shown.
  w.onSpawn = () => {
    w.files[`${AUTH}/proposal.md`] = '# Proposta\n\nEditada no Helix.\n'
  }
  await ui.press({ key: 'act-helix' })
  await pause(20)
  expect(await ui.find({ key: 'act-reconcile' })).toBeDefined()
  expect((await ui.find({ key: 'file-body' }))?.props.text).toContain('Editada no Helix')
  await ui.unmount()
})

test('helix opens as a herdr modal, once per file, and reconciles the change it came from', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  const w = world(on, ['add-auth', 'add-billing'], true)
  w.env = { HERDR_PANE_ID: 'p1' }
  let isAlive = true
  w.answer = argv => {
    const line = argv.join(' ')

    return line.startsWith('herdr pane split')
      ? { exitCode: 0, stdout: '{"pane_id":"p9"}' }
      : line.startsWith('herdr pane get')
        ? { exitCode: isAlive ? 0 : 1, stdout: '' }
        : undefined
  }
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'tab-files' })
  await ui.press({ key: 'file:REVIEW.md' })

  await ui.press({ key: 'act-helix' })
  const herdr = w.ran.filter(argv => argv[0] === 'herdr' && argv[2] !== 'get').map(argv => argv.join(' '))
  expect(herdr).toEqual([
    `herdr pane split p1 --direction right --cwd ${BILLING} --focus`,
    'herdr pane zoom p9 --on',
    `herdr pane run p9 hx '${BILLING}/REVIEW.md'; exit`,
  ])

  // Twice on the same file: refused.
  await ui.press({ key: 'act-helix' })
  expect(w.toasts.at(-1)).toContain('já aberto no Helix')
  expect(w.ran.filter(argv => argv.join(' ').startsWith('herdr pane split')).length).toBe(1)

  // The person moves to add-auth; Helix saves add-billing's file and exits.
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-up' })
  w.files[`${BILLING}/REVIEW.md`] = '# Revisão\n- [ ] Nova pergunta?\n'
  isAlive = false
  await clock.advance(1600)
  await ui.press({ key: 'tab-files' })
  expect(await ui.find({ key: 'act-reconcile' })).toBeUndefined()
  await ui.press({ key: 'tab-changes' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'tab-files' })
  expect(await ui.find({ key: 'act-reconcile' })).toBeDefined()

  // A failing `pane run` closes the pane it split.
  isAlive = true
  w.answer = argv => {
    const line = argv.join(' ')

    return line.startsWith('herdr pane split')
      ? { exitCode: 0, stdout: '{"pane_id":"p7"}' }
      : line.startsWith('herdr pane run')
        ? { exitCode: 1, stdout: '' }
        : undefined
  }
  await ui.press({ key: 'file:INTENT.md' })
  await ui.press({ key: 'act-helix' })
  expect(w.ran.some(argv => argv.join(' ') === 'herdr pane close p7')).toBe(true)
  expect(w.toasts.at(-1)).toContain('herdr: falhou')
  await ui.unmount()
})
