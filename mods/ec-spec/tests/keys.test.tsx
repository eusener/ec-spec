import { expect, test } from 'claude-code/testing'

import { mergeKeybindings } from '../hooks/keys.js'

const WANTED = { 'ctrl+x 5': 'settings:periodDay', 'ctrl+x 9': 'modelPicker:increaseEffort' }

const read = (text: string | undefined) => JSON.parse(text ?? '') as { bindings: unknown[] }

test('mergeKeybindings creates the file when there is none', () => {
  const merged = mergeKeybindings(undefined, WANTED)

  expect(merged.kind).toBe('ok')
  if (merged.kind === 'ok') {
    expect(merged.added).toEqual(['ctrl+x 5', 'ctrl+x 9'])
    expect(read(merged.text).bindings).toEqual([{ context: 'Global', bindings: WANTED }])
  }
})

test('mergeKeybindings keeps what the person bound, and other contexts', () => {
  const chat = { context: 'Chat', bindings: { 'ctrl+x 5': 'chat:submit' } }
  const merged = mergeKeybindings(
    JSON.stringify({ bindings: [chat, { context: 'Global', bindings: { 'ctrl+x 9': 'app:redraw' } }] }),
    WANTED,
  )

  expect(merged.kind).toBe('ok')
  if (merged.kind === 'ok') {
    expect(merged.added).toEqual(['ctrl+x 5'])
    expect(merged.kept).toEqual([{ key: 'ctrl+x 9', has: 'app:redraw' }])
    expect(read(merged.text).bindings).toEqual([
      chat,
      { context: 'Global', bindings: { 'ctrl+x 9': 'app:redraw', 'ctrl+x 5': 'settings:periodDay' } },
    ])
  }
})

test('mergeKeybindings writes nothing when all is there or the file is bad', () => {
  const full = mergeKeybindings(JSON.stringify({ bindings: [{ context: 'Global', bindings: WANTED }] }), WANTED)

  expect(full).toEqual({ kind: 'ok', text: undefined, added: [], kept: [] })
  for (const bad of ['{ nope', '[]', '{"bindings":{}}', '{"bindings":[null]}']) {
    expect(mergeKeybindings(bad, WANTED)).toEqual({ kind: 'invalid' })
  }
})

test('/ec-spec install-keys backs the file up, then writes it', async ($, on) => {
  const target = '/home/me/.claude/keybindings.json'
  const before = '{"bindings":[]}'
  const written: [string, string][] = []

  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/me' : undefined }))
  on('fs.exists', () => ({ value: true }))
  on('fs.read', () => ({ value: before as never }))
  on('fs.write', (_, e) => {
    written.push([e.path, e.text])

    return { value: {} as never }
  })

  const ran = await $.command.run({ command: 'ec-spec', args: 'install-keys' } as never)

  expect(written.map(([path]) => path)).toEqual([`${target}.bak`, target])
  expect(written[0]?.[1]).toBe(before)
  expect(written[1]?.[1]).toContain('ctrl+x 7')
  expect(ran.text).toContain('Atalhos instalados')
})
