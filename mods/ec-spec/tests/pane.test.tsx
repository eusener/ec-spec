import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'ec-spec',
  component: 'Pane',
  requestId: 'ec-spec',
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

const LIST = JSON.stringify({
  changes: [
    { name: 'add-auth', completedTasks: 1, totalTasks: 3, lastModified: '2026-11-28T10:00:00Z', status: 'in-progress' },
    { name: 'add-billing', completedTasks: 0, totalTasks: 2, lastModified: '2026-11-27T10:00:00Z', status: 'in-progress' },
  ],
  root: { path: ROOT, source: 'nearest' },
})

const artifacts = [
  { id: 'proposal', status: 'done', requires: [] },
  { id: 'specs', status: 'done', requires: ['proposal'] },
  { id: 'design', status: 'ready', requires: ['proposal'] },
  { id: 'tasks', status: 'blocked', requires: ['specs', 'design'] },
]

const STATUS = JSON.stringify({
  changes: ['add-auth', 'add-billing'].map(name => ({
    changeName: name,
    schemaName: 'spec-driven',
    changeRoot: `${CHANGES}/${name}`,
    isPlanningComplete: false,
    artifacts,
    artifactPaths: { specs: { existingOutputPaths: [`${CHANGES}/${name}/specs/accounts/spec.md`] } },
  })),
})

const ARCHIVED = JSON.stringify({ changes: [{ name: '2026-11-01-setup', archived: true }], root: { path: ROOT } })

const FILES: Record<string, string> = {
  [`${CHANGES}/add-billing/INTENT.md`]: [
    '---',
    'change: add-billing',
    'depends_on: [add-auth, setup]',
    '---',
    '',
    '# Intent: Cobrança',
    '',
    '## Objetivo',
    '',
    'Cobrar assinaturas mensais.',
    '',
  ].join('\n'),
  [`${CHANGES}/add-billing/REVIEW.md`]: [
    '# Revisão elephant-goldfish',
    '- [x] **[menor]** (proposal.md) Qual moeda?',
    '  - Elephant: BRL.',
    '- [ ] **[bloqueante]** (design.md) Quem emite a nota fiscal?',
  ].join('\n'),
  [`${CHANGES}/add-auth/tasks.md`]: [
    '# Tasks',
    '## 1. Base',
    '- [x] 1.1 Criar tabela',
    '## 2. Login',
    '- [ ] 2.1 Tela de login',
    '- [ ] 2.2 Sessão',
  ].join('\n'),
  [`/plugin/.claude-plugin/plugin.json`]: '{"name":"ec-spec","version":"1.2.3"}',
}

test('the pane lists changes, their review and dependencies, and its keys send prompts', async ($, on) => {
  const submitted: string[] = []

  // Nothing sits beneath the plugin: each hook here stands for the engine.
  on('command.register', () => ({ value: { command: 'ec-spec' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: {} as never }))
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: ROOT }))
  on('fs.exists', (_, e) => ({
    value: (String((e as { path: string }).path).endsWith('plugin.json') ||
      String((e as { path: string }).path) in FILES) as never,
  }))
  on('fs.read', (_, e) => {
    const path = String((e as { path: string }).path)

    return { value: (path.endsWith('plugin.json') ? FILES['/plugin/.claude-plugin/plugin.json'] : FILES[path] ?? '') as never }
  })
  on('process.run', (_, e) => {
    const line = [...(e as { argv: readonly string[] }).argv].join(' ')
    const stdout = line.includes('list --archived')
      ? ARCHIVED
      : line.includes('openspec list')
        ? LIST
        : line.includes('status --all')
          ? STATUS
          : line.includes('validate')
            ? JSON.stringify({ items: [{ id: 'add-auth', valid: true, issues: [] }] })
            : ''

    return { value: { exitCode: 0, stdout, stderr: '' } as never }
  })
  on('prompt.submit', (_, e) => {
    submitted.push(e.text)

    return { text: e.text }
  })
  on('clock.every', () => ({ value: { cancel: () => undefined } as never }))
  on('ui.toast', () => ({ value: undefined as never }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'refresh' })

    expect((await ui.find({ key: 'brand' }))?.text).toContain('ec-spec')
    // Changes: both listed, the first selected; the keys' legend is drawn.
    expect((await ui.find({ key: 'change:add-auth' }))?.text).toContain('add-auth')
    expect((await ui.find({ key: 'change:add-billing' }))?.text).toContain('add-billing')
    expect((await ui.find({ key: 'key-review' }))?.text).toContain('revisar')
    expect((await ui.find({ key: 'key-apply' }))?.text).toContain('executar')

    // j walks to add-billing; its detail shows the intent, the blocked
    // dependency and the open review question.
    await ui.press({ key: 'key-down' })
    await ui.press({ key: 'tab-detail' })
    expect((await ui.find({ type: 'Text', text: /Cobrar assinaturas mensais/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /depende de add-auth, setup/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /1 respondida\(s\), 1 aberta\(s\)/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /Quem emite a nota fiscal/ }))?.text).toBeTruthy()

    // Deps: add-auth is pending (blocks), setup is archived (satisfied).
    await ui.press({ key: 'tab-deps' })
    expect((await ui.find({ type: 'Text', text: /add-auth.*em andamento/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /setup.*arquivada/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /bloqueia add-billing/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /accounts:/ }))?.text).toBeTruthy()

    // Review (v) sends the elephant-goldfish prompt for the selected change.
    await ui.press({ key: 'tab-detail' })
    await ui.press({ key: 'key-review' })
    expect(submitted.at(-1)).toContain('ec-spec:review')
    expect(submitted.at(-1)).toContain('"add-billing"')

    // Apply on a blocked change asks for a second press first.
    const before = submitted.length
    await ui.press({ key: 'key-apply' })
    expect(submitted.length).toBe(before)
    await ui.press({ key: 'key-apply' })
    expect(submitted.at(-1)).toContain('openspec-apply-change')

    // Archive (z, in Changes) arms, then sends.
    await ui.press({ key: 'tab-changes' })
    await ui.press({ key: 'key-archive' })
    expect((await ui.find({ key: 'key-archive' }))?.text).toContain('arquivar? z de novo')
    expect(submitted.at(-1)).toContain('openspec-apply-change')
    await ui.press({ key: 'key-archive' })
    expect(submitted.at(-1)).toContain('openspec-archive-change')

    // Back to the first change for the next surface.
    await ui.press({ key: 'key-up' })
    await ui.unmount()
  }

  // A tool call on a change marks it running in the list.
  await $.tool.call({ tool: 'Bash', command: 'openspec instructions apply --change "add-auth" --json' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /implementando/ }))?.text).toBeTruthy()
  await ui.unmount()
})

test('the openspec skills are extended with INTENT.md and the elephant-goldfish review', async ($, on) => {
  on('skill.prompt', (_, e) => ({ text: e.text }))

  const propose = await $.skill.prompt({ skill: 'openspec-propose', text: 'BASE' })
  expect(propose.text.startsWith('BASE')).toBe(true)
  expect(propose.text).toContain('INTENT.md')
  expect(propose.text).toContain('ec-spec:review')

  const apply = await $.skill.prompt({ skill: 'openspec-apply-change', text: 'BASE' })
  expect(apply.text).toContain('REVIEW.md')

  const other = await $.skill.prompt({ skill: 'openspec-explore', text: 'BASE' })
  expect(other.text).toBe('BASE')
})
