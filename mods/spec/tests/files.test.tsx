import { expect, test } from 'claude-code/testing'

import { fileLabel, forField, hashText, planningFiles, resolveFile, toSave } from '../hooks/register.js'

const file = (name: string, isLink = false) => ({ name, kind: 'file', isLink })
const dir = (name: string, isLink = false) => ({ name, kind: 'dir', isLink })

test('planningFiles lists what exists, in the flow order', () => {
  const root = [
    file('REVIEW.md'),
    file('tasks.md'),
    file('design.md'),
    dir('specs'),
    file('proposal.md'),
    file('INTENT.md'),
    file('.openspec.yaml'),
  ]
  const specs = [dir('payments'), dir('accounts')]
  const capabilities = { accounts: [file('spec.md')], payments: [file('spec.md')] }

  expect(planningFiles(root, specs, capabilities)).toEqual([
    'INTENT.md',
    'proposal.md',
    'specs/accounts/spec.md',
    'specs/payments/spec.md',
    'design.md',
    'tasks.md',
    'REVIEW.md',
  ])
  expect(planningFiles([file('INTENT.md'), file('proposal.md')], [], {})).toEqual(['INTENT.md', 'proposal.md'])
})

test('planningFiles leaves out links and odd capability names', () => {
  const root = [file('INTENT.md'), file('design.md', true), dir('specs')]
  const specs = [dir('a b'), dir('..'), dir('linked', true), dir('ok')]
  const capabilities = {
    'a b': [file('spec.md')],
    '..': [file('spec.md')],
    linked: [file('spec.md')],
    ok: [file('spec.md', true)],
  }

  expect(planningFiles(root, specs, capabilities)).toEqual(['INTENT.md'])
  // A specs folder that is itself a link is not followed.
  expect(planningFiles([dir('specs', true)], [dir('ok')], { ok: [file('spec.md')] })).toEqual([])
})

test('resolveFile only answers the change own planning files', () => {
  const change = { root: '/repo/openspec/changes/x', files: ['INTENT.md', 'specs/a/spec.md'] }

  expect(resolveFile(change, 'INTENT.md')).toBe('/repo/openspec/changes/x/INTENT.md')
  expect(resolveFile(change, 'specs/a/spec.md')).toBe('/repo/openspec/changes/x/specs/a/spec.md')
  expect(resolveFile(change, '../x')).toBeUndefined()
  expect(resolveFile(change, 'openspec/specs/a/spec.md')).toBeUndefined()
  expect(resolveFile(change, 'design.md')).toBeUndefined()
  expect(resolveFile(change, '')).toBeUndefined()
})

test('hashText tells texts apart and is stable', () => {
  expect(hashText('abc')).toBe(hashText('abc'))
  expect(hashText('abc') === hashText('abd')).toBe(false)
  expect(hashText('')).toBe('1505')
})

test('toSave keeps the line breaks the file had', () => {
  expect(toSave('a\nb\n', 'a\nc')).toBe('a\nc\n')
  expect(toSave('a\r\nb\r\n', 'a\nc')).toBe('a\r\nc\r\n')
  // Mixed breaks: written with LF.
  expect(toSave('a\r\nb\nc', 'a\nb\nd')).toBe('a\nb\nd')
  expect(toSave('a', 'b')).toBe('b')
  expect(forField('a\r\nb')).toBe('a\nb')
  expect(fileLabel('specs/accounts/spec.md')).toBe('spec · accounts')
  expect(fileLabel('INTENT.md')).toBe('INTENT.md')
})
