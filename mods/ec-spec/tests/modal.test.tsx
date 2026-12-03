import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

// The pane's look and its modal keyboard (change unify-mods-ui-modal-keys).

type On = Parameters<TestBody>[1]
type Engine = Parameters<TestBody>[0]
type Found = { key: string | undefined; text: string; props: Record<string, unknown> }
type Mounted = { findAll: (query: { type: string }) => Promise<readonly Found[]> }

const ROOT = '/repo'
const CHANGES = `${ROOT}/openspec/changes`
const RUNTIME = '/run/user/1000'
const MODE_FILE = `${RUNTIME}/claude-mods/sess-1/ec-spec.mode`

const pane = (isFocused: boolean, bodyColumns = 46) =>
  ({
    plugin: 'ec-spec',
    component: 'Pane',
    requestId: 'ec-spec',
    surface: 'terminal',
    props: {
      title: 'ec-spec',
      isFocused,
      bodyColumns,
      placement: 'dock',
      scroll: { offset: 0, bodyRows: 40 },
      view: {},
    },
  }) as const

const STATUS_LINE = {
  plugin: 'ec-spec',
  component: 'StatusLine',
  requestId: 'status',
  surface: 'terminal',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 2, columns: 120 },
} as const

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
        { id: 'design', status: 'ready', requires: ['proposal'] },
        { id: 'tasks', status: 'blocked', requires: ['design'] },
      ],
      artifactPaths: {},
    })),
  })

type World = {
  names: string[]
  files: Record<string, string>
  writes: Map<string, string>
  toasts: string[]
  submitted: string[]
  commands: string[]
  opened: { focus?: boolean }[]
  clock: ReturnType<typeof mock.clock>
  isFocused: boolean
  list: () => { exitCode: number; stdout: string; stderr: string } | 'throw'
}

const world = (on: On, names = ['add-auth', 'add-billing']): World => {
  const w: World = {
    names,
    files: {
      [`${CHANGES}/add-auth/proposal.md`]: '# Proposta\n',
      [`${CHANGES}/add-billing/INTENT.md`]:
        '---\nchange: add-billing\ndepends_on: [add-auth]\n---\n\n# Intent: Cobrança\n\n## Objetivo\n\nCobrar.\n',
    },
    writes: new Map(),
    toasts: [],
    submitted: [],
    commands: [],
    opened: [],
    clock: undefined as never,
    isFocused: false,
    list: () => ({ exitCode: 0, stdout: listOf(w.names), stderr: '' }),
  }
  const dirOf = (path: string) =>
    Object.keys(w.files)
      .filter(file => file.startsWith(`${path}/`))
      .map(file => file.slice(path.length + 1).split('/')[0] ?? '')
      .filter((name, at, all) => all.indexOf(name) === at)
      .map(name => ({ name, kind: `${path}/${name}` in w.files ? 'file' : 'dir' }))

  on('command.register', (_, e) => {
    const name = String((e as { name: string }).name)
    w.commands.push(name)

    return { value: { command: name } }
  })
  on('ui.open', (_, e) => {
    w.opened.push(e as { focus?: boolean })
    if ((e as { focus?: boolean }).focus === true) w.isFocused = true

    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: {} as never }))
  on('ui.panes', () => ({
    value: [{ id: 'ec-spec', title: 'ec-spec', isShown: true, isFocused: w.isFocused, isPlaced: true }] as never,
  }))
  on('ui.toast', (_, e) => {
    w.toasts.push(String((e as { text?: string }).text ?? e))

    return { value: undefined as never }
  })
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: ROOT }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('env.get', (_, e) => {
    const name = (e as { name?: string }).name

    return { value: (name === 'XDG_RUNTIME_DIR' ? RUNTIME : undefined) as never }
  })
  w.clock = mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.exists', (_, e) => {
    const path = String((e as { path: string }).path)

    return { value: (path.endsWith('plugin.json') || path in w.files || dirOf(path).length > 0) as never }
  })
  on('fs.read', (_, e) => {
    const path = String((e as { path: string }).path)

    if (path.endsWith('plugin.json')) return { value: '{"name":"ec-spec","version":"1.2.3"}' as never }
    if (!(path in w.files)) throw new Error(`ENOENT: ${path}`)

    return { value: w.files[path] as never }
  })
  on('fs.list', (_, e) => ({ value: dirOf(String((e as { path?: string }).path ?? '')) as never }))
  on('fs.write', (_, e) => {
    const { path, text } = e as unknown as { path: string; text: string }
    w.writes.set(path, text)

    return { value: undefined as never }
  })
  on('process.run', (_, e) => {
    const line = [...(e as { argv: readonly string[] }).argv].join(' ')

    if (line.includes('list --archived')) {
      return { value: { exitCode: 0, stdout: '{"changes":[]}', stderr: '' } as never }
    }
    if (line.includes('openspec list')) {
      const told = w.list()
      if (told === 'throw') throw new Error('spawn openspec ENOENT')

      return { value: told as never }
    }
    if (line.includes('status --all')) {
      return { value: { exitCode: 0, stdout: statusOf(w.names), stderr: '' } as never }
    }
    if (line.includes('validate')) {
      return { value: { exitCode: 0, stdout: '{"items":[{"valid":true,"issues":[]}]}', stderr: '' } as never }
    }

    return { value: { exitCode: 0, stdout: '', stderr: '' } as never }
  })
  on('prompt.submit', (_, e) => {
    w.submitted.push(e.text)

    return { text: e.text }
  })

  return w
}

const start = async ($: Engine, w: World, isFocused: boolean, bodyColumns = 46) => {
  w.isFocused = isFocused
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })
  const first = await $.ui.mount(pane(isFocused, bodyColumns))
  await first.press({ key: 'refresh' })
  // A drawing mounted while session.start's own refresh lands can keep the
  // older tree: draw again once the data is in.
  await first.unmount()

  return $.ui.mount(pane(isFocused, bodyColumns))
}

/** The legend's keys, as drawn (`key-<id>` Buttons). */
const legend = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Button' }))
    .map(one => one.key ?? '')
    .filter(key => key.startsWith('key-'))
    .map(key => key.slice(4))

const hotkeys = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Button' })).map(one => (one.props as { hotkey?: string }).hotkey).filter(Boolean)

const marked = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Button' }))
    .filter(one => (one.key ?? '').startsWith('change:') && one.text.startsWith('❯'))
    .map(one => (one.key ?? '').slice('change:'.length))

const ALLOWED = new Set(['claude', 'subtle', 'text', 'inverseText', 'success', 'warning', 'error', '#c084fc', '#60a5fa', '#f59e0b'])

// ── 3.2 – 3.4: colors, header, tabs, footer ─────────────────────────────────

test('NORMAL: header rule without CODE, numbered tabs, footer with the entry chords', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)

  const header = await ui.find({ key: 'header' })
  expect(header?.text.startsWith('── ec-spec v1.2.3 ─')).toBe(true)
  expect(w.commands).toContain('ec-spec')
  expect(w.commands).not.toContain('spec')
  expect(header?.text).not.toContain('CODE')
  expect(header?.text).not.toContain('repo')
  const tabs = await ui.find({ key: 'tabs' })
  expect(tabs?.text).toContain('1 Changes')
  expect(tabs?.text).toContain('3 Arquivos')
  expect(tabs?.text).not.toContain(':')
  expect((await ui.find({ key: 'key-enter' }))?.text).toBe('ctrl+x 9 entrar · ctrl+x 5-7 abas')

  // Only the glance's color names and accents are painted.
  for (const one of [...(await ui.findAll({ type: 'Text' }))]) {
    const { color, backgroundColor } = one.props as { color?: string; backgroundColor?: string }
    if (color !== undefined) expect(ALLOWED.has(color)).toBe(true)
    if (backgroundColor !== undefined) expect(ALLOWED.has(backgroundColor)).toBe(true)
  }
  await ui.unmount()
})

test('CODE shows the chip; at 30 columns header, tabs and keys stay one row each', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true, 30)

  expect((await ui.find({ key: 'header' }))?.text).toContain(' CODE ')
  for (const key of ['header', 'tabs', 'keys']) {
    const box = await ui.find({ key })
    expect(box?.props.height).toBe(1)
    expect(box?.props.overflow).toBe('hidden')
  }
  // The legend ends on the help key, kept apart from what is cut.
  expect((await legend(ui)).at(-1)).toBe('help')
  await ui.unmount()
})

// ── 3.5 – 3.6: errors and empty states ──────────────────────────────────────

test('openspec missing: says how to install, not openspec init', async ($, on) => {
  const w = world(on)
  w.list = () => 'throw'
  const ui = await start($, w, false)
  expect(await ui.find({ type: 'Text', text: /CLI `openspec` não encontrado/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /npm i -g @fission-ai\/openspec/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /openspec init/ })).toBeUndefined()
  await ui.unmount()
})

test('openspec failing: the first stderr line and the CLI hint, not openspec init', async ($, on) => {
  const w = world(on)
  w.list = () => ({
    exitCode: 1,
    stdout: '',
    stderr: 'mise ERROR openspec is not provided by the active node\nmore detail',
  })
  const ui = await start($, w, false)
  expect(await ui.find({ type: 'Text', text: /`openspec list` falhou/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^mise ERROR openspec is not provided by the active node$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /confira a instalação do CLI/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /openspec init/ })).toBeUndefined()
  await ui.unmount()
})

test('no OpenSpec root: suggests openspec init', async ($, on) => {
  const w = world(on)
  w.list = () => ({ exitCode: 1, stdout: '{"changes":[],"root":null}', stderr: '' })
  const ui = await start($, w, false)
  expect(await ui.find({ type: 'Text', text: /esta pasta não usa OpenSpec/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /openspec init/ })).toBeDefined()
  await ui.unmount()
})

test('no active change: says so and shows n nova change', async ($, on) => {
  const w = world(on, [])
  const ui = await start($, w, true)
  expect(await ui.find({ type: 'Text', text: /Nenhuma change ativa/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^n nova change$/ })).toBeDefined()
  expect(await legend(ui)).toContain('create')
  await ui.unmount()
})

// ── 4.1: keymap, per tab ────────────────────────────────────────────────────

test('each tab draws (and arms) only its keys', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  expect(await legend(ui)).toEqual(['apply', 'review', 'validate', 'archive', 'filter', 'create', 'insert', 'down', 'up', 'open', 'ends', 'collapse', 'help'])
  await ui.press({ key: 'tab-detail' })
  // add-auth has one artifact with a file: one row, so no g.
  expect(await legend(ui)).toEqual(['apply', 'review', 'validate', 'create', 'down', 'up', 'open', 'collapse', 'help'])
  await ui.press({ key: 'tab-files' })
  expect(await legend(ui)).toEqual(['down', 'up', 'open', 'collapse', 'help'])
  await ui.press({ key: 'file:proposal.md' })
  expect(await legend(ui)).toEqual(['insert', 'helix', 'back', 'collapse', 'help'])
  expect((await ui.find({ key: 'key-insert' }))?.text).toContain('editar aqui')
  // i opens the quick edit; in its field no key of the map is armed (INSERT).
  await ui.press({ key: 'key-insert' })
  expect(await ui.find({ key: 'edit-file' })).toBeDefined()
  expect((await hotkeys(ui)).length).toBe(0)
  await ui.press({ key: 'tab-detail' }) // 2 / alt+6: refused while editing
  expect(await ui.find({ key: 'edit-file' })).toBeDefined()
  expect(w.toasts.at(-1)).toContain('grave ou cancele')
  await ui.press({ key: 'edit-cancel' })
  expect(await ui.find({ key: 'edit-file' })).toBeUndefined()
  await ui.press({ key: 'tab-deps' })
  expect(await legend(ui)).toEqual(['collapse', 'help'])

  // 5–9 do nothing in CODE: only a trap holds them, so they stay in the pane.
  // a no longer opens Files. Every letter and digit is armed once.
  const buttons = await ui.findAll({ type: 'Button' })
  const real = buttons.filter(one => !(one.key ?? '').startsWith('trap-'))
  const armed = real.map(one => (one.props as { hotkey?: string }).hotkey).filter(Boolean)
  for (const key of ['5', '6', '7', '8', '9', 'a']) {
    expect(armed).not.toContain(key)
    expect(buttons.some(one => one.key === `trap-${key}`)).toBe(true)
  }
  const all = buttons.map(one => (one.props as { hotkey?: string }).hotkey).filter(Boolean)
  expect([...all].sort()).toEqual([...'abcdefghijklmnopqrstuvwxyz0123456789-'].sort())
  // The old chords are gone: alt+x (plugin:install) is no Button's action.
  const actions = (await ui.findAll({ type: 'Button' })).map(one => (one.props as { action?: string }).action)
  expect(actions.filter(Boolean).sort()).toEqual([
    'modelPicker:increaseEffort',
    'settings:periodDay',
    'settings:periodWeek',
    'settings:sortByTokens',
  ])
  await ui.unmount()
})

test('alt+<tab> from the prompt: a hidden tab switches in NORMAL, the shown one enters CODE', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)
  w.opened.length = 0

  await ui.press({ key: 'tab-detail' }) // alt+6, Changes on show
  expect((await ui.find({ key: 'tabs' }))?.text).toContain(' 2 Detalhe ')
  expect(w.opened.some(one => one.focus === true)).toBe(false)

  await ui.press({ key: 'tab-detail' }) // alt+6 again, Detalhe on show
  expect(w.opened.some(one => one.focus === true)).toBe(true)

  // alt+9 enters CODE from anywhere.
  w.opened.length = 0
  await ui.press({ key: 'brand' })
  expect(w.opened.some(one => one.focus === true)).toBe(true)
  await ui.unmount()
})

// ── 4.2: cursor ─────────────────────────────────────────────────────────────

test('g goes to the end then the top; l on a Detail artifact opens it; h goes back', async ($, on) => {
  const w = world(on, ['add-auth', 'add-billing', 'add-log'])
  const ui = await start($, w, true)

  expect(await marked(ui)).toEqual(['add-auth'])
  await ui.press({ key: 'key-ends' })
  expect(await marked(ui)).toEqual(['add-log'])
  await ui.press({ key: 'key-ends' })
  expect(await marked(ui)).toEqual(['add-auth'])
  await ui.press({ key: 'key-up' }) // wraps
  expect(await marked(ui)).toEqual(['add-log'])

  await ui.press({ key: 'key-down' }) // back to add-auth
  await ui.press({ key: 'tab-detail' })
  // add-auth has only proposal.md: the first row with a file.
  expect((await ui.find({ key: 'artifact:proposal' }))?.text.startsWith('❯')).toBe(true)
  await ui.press({ key: 'key-open' })
  expect((await ui.find({ key: 'tabs' }))?.text).toContain(' Arquivos ')
  expect(await ui.find({ key: 'file-body' })).toBeDefined()
  await ui.press({ key: 'key-back' })
  expect(await ui.find({ key: 'file-body' })).toBeUndefined()
  expect(await ui.find({ key: 'file:proposal.md' })).toBeDefined()
  await ui.unmount()
})

// ── 4.3: two presses ────────────────────────────────────────────────────────

test('z, z archives; z, j, z does not', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  await ui.press({ key: 'key-archive' })
  expect((await ui.find({ key: 'key-archive' }))?.text).toContain('arquivar? z de novo')
  expect(w.submitted).toEqual([])
  await ui.press({ key: 'key-down' })
  expect((await ui.find({ key: 'key-archive' }))?.text).not.toContain('de novo')
  await ui.press({ key: 'key-archive' })
  expect(w.submitted).toEqual([])
  await ui.press({ key: 'key-archive' })
  expect(w.submitted.at(-1)).toContain('openspec-archive-change')
  expect(w.submitted.at(-1)).toContain('"add-billing"')
  await ui.unmount()
})

test('x with a pending dependency asks first; without one it runs at once', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  await ui.press({ key: 'key-apply' }) // add-auth: no dependency
  expect(w.submitted.at(-1)).toContain('"add-auth"')

  await ui.press({ key: 'key-down' }) // add-billing depends on add-auth
  const before = w.submitted.length
  await ui.press({ key: 'key-apply' })
  expect(w.submitted.length).toBe(before)
  expect((await ui.find({ key: 'key-apply' }))?.text).toContain('executar? x de novo')
  await ui.press({ key: 'key-apply' })
  expect(w.submitted.at(-1)).toContain('openspec-apply-change')
  expect(w.submitted.at(-1)).toContain('"add-billing"')
  await ui.unmount()
})

// ── 4.4: mode ───────────────────────────────────────────────────────────────

test('the mode goes to the status line and to the ec-spec.mode file', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)
  const fileMode = () => JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode as string

  expect(fileMode()).toBe('normal')
  let status = await $.ui.mount(STATUS_LINE)
  expect(await status.find({ type: 'Text', text: /CODE|INSERT/ })).toBeUndefined()
  await status.unmount()

  await ui.press({ key: 'brand' }) // alt+9
  expect(fileMode()).toBe('code')
  status = await $.ui.mount(STATUS_LINE)
  expect(await status.find({ type: 'Text', text: /^ CODE · ec-spec $/ })).toBeDefined()
  expect(await status.find({ type: 'Text', text: /2 changes/ })).toBeDefined()
  await status.unmount()

  await ui.press({ key: 'new-focus' }) // n: the new change's field
  expect(fileMode()).toBe('insert')
  status = await $.ui.mount(STATUS_LINE)
  expect(await status.find({ type: 'Text', text: /^ INSERT · ec-spec $/ })).toBeDefined()
  await status.unmount()

  // esc: the engine takes the keyboard back; the clock notices.
  w.isFocused = false
  await w.clock.advance(1000)
  expect(fileMode()).toBe('normal')
  await ui.unmount()
})

test('leaving CODE drops a pending second press', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await w.clock.advance(1000)

  await ui.press({ key: 'key-archive' })
  w.isFocused = false
  await w.clock.advance(1000)
  w.isFocused = true
  await w.clock.advance(1000)
  await ui.press({ key: 'key-archive' })
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

// ── 4.5: help ───────────────────────────────────────────────────────────────

test('0 opens the grouped help in place of the tab, 0 closes it', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'key-down' })

  await ui.press({ key: 'key-help' })
  for (const group of [/^Comum$/, /^Esta aba$/, /^Pelo prompt$/]) {
    expect(await ui.find({ type: 'Text', text: group })).toBeDefined()
  }
  expect(await ui.find({ type: 'Text', text: /^z\s+arquivar$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /ctrl\+x 9/ })).toBeDefined()
  expect(await ui.find({ key: 'change:add-auth' })).toBeUndefined()

  await ui.press({ key: 'key-help' })
  expect(await ui.find({ type: 'Text', text: /^Pelo prompt$/ })).toBeUndefined()
  expect(await marked(ui)).toEqual(['add-billing'])
  await ui.unmount()
})

// ── 4.6: filter ─────────────────────────────────────────────────────────────

test('the Changes filter', async ($, on) => {
  const w = world(on, ['add-auth', 'fix-ui', 'add-log'])
  const ui = await start($, w, true)
  const fileMode = () => JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode as string
  const rows = async () =>
    (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => key.startsWith('change:'))

  // The cursor on fix-ui, which the filter hides: it goes to the first visible.
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['fix-ui'])

  await ui.press({ key: 'key-filter' })
  expect(await ui.find({ key: 'filter' })).toBeDefined()
  expect(fileMode()).toBe('insert')
  await ui.input({ key: 'filter', text: 'ADD' })
  expect(await rows()).toEqual(['change:add-auth', 'change:add-log'])
  expect((await ui.find({ key: 'filter-line' }))?.text).toBe('filtro: ADD ×')
  expect(await marked(ui)).toEqual(['add-auth'])
  // Enter gave the ring back to the pane: CODE again.
  expect(fileMode()).toBe('code')

  // f with the filter on reopens the field with it; saving empty clears.
  await ui.press({ key: 'key-filter' })
  expect((await ui.find({ key: 'filter' }))?.props.value).toBe('ADD')
  await ui.input({ key: 'filter', text: '' })
  expect((await rows()).length).toBe(3)

  // Nothing found: says so, no cursor, l does nothing.
  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'zzz' })
  expect(await ui.find({ type: 'Text', text: /nada com «zzz»/ })).toBeDefined()
  expect(await marked(ui)).toEqual([])
  expect(await legend(ui)).not.toContain('open')

  // A tab change clears it; f does not act in Detail.
  await ui.press({ key: 'tab-detail' })
  expect(await legend(ui)).not.toContain('filter')
  await ui.press({ key: 'tab-changes' })
  expect((await rows()).length).toBe(3)

  // The × clears too.
  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'fix' })
  await ui.press({ key: 'filter-clear' })
  expect((await rows()).length).toBe(3)
  await ui.unmount()
})

// ── Collapse ([-] / -) ──────────────────────────────────────────────────────

const bandOf = ($: Engine) =>
  $.ui.mount({
    plugin: 'ec-spec',
    component: 'AbovePrompt',
    requestId: 'band',
    props: {
      hasSurvey: false,
      isCollapsed: false,
      isWorking: false,
      maxRows: 3,
      bodyColumns: 120,
      scroll: { offset: 0, bodyRows: 3 },
      view: {},
    },
    surface: 'terminal',
  } as never)

test('- closes the pane into a row above the prompt; the row reopens it focused', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  const before = await bandOf($)
  expect(await before.find({ key: 'reopen' })).toBeUndefined()
  // Open, an unseen Button keeps the chord alive for a hidden dock tab.
  expect(await before.find({ key: 'enter-hidden' })).toBeDefined()
  await before.unmount()

  expect((await ui.find({ key: 'collapse' }))?.text).toBe('[-]')
  await ui.press({ key: 'key-collapse' }) // - in CODE
  await ui.unmount()

  const band = await bandOf($)
  const row = await band.find({ key: 'reopen' })
  expect(row?.text).toBe('── ec-spec [+] ctrl+x 9 abre')
  w.opened.length = 0
  await band.press({ key: 'reopen' })
  expect(w.opened.some(one => one.focus === true)).toBe(true)
  await band.unmount()

  const after = await bandOf($)
  expect(await after.find({ key: 'reopen' })).toBeUndefined()
  await after.unmount()
})
