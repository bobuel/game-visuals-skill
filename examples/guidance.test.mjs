import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const skill = resolve(root, '.agents/skills/game-visuals')
const refs = resolve(skill, 'references')
const read = path => readFileSync(path, 'utf8')

test('local Markdown links resolve and every guide is reachable without cycles', () => {
  const visited = new Set()
  const active = new Set()
  function visit(file) {
    assert(!active.has(file), 'Circular guide path: ' + [...active, file].join(' -> '))
    if (visited.has(file)) return
    active.add(file)
    for (const [, link] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|mailto:)/i.test(link)) continue
      const [path, anchor] = decodeURIComponent(link).split('#')
      const target = path ? resolve(dirname(file), path) : file
      assert(existsSync(target), file + ' missing ' + link)
      if (anchor) {
        const ids = [...read(target).matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
          title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-'))
        assert(ids.includes(anchor), file + ' missing heading ' + link)
      }
      if (target !== file && target.endsWith('.md')) visit(target)
    }
    active.delete(file)
    visited.add(file)
  }
  visit(resolve(skill, 'SKILL.md'))
  for (const guide of readdirSync(refs).filter(name => name.endsWith('.md'))) {
    assert(visited.has(resolve(refs, guide)), 'Unreachable guide: ' + guide)
  }
  for (const dir of [root, skill, resolve(root, 'worlds')]) visit(resolve(dir, 'README.md'))
})

test('each game type has a unique name, playable test, local guide and failure case', () => {
  const table = read(resolve(refs, 'game-types.md')).split(/\n\s*\n/).find(p => p.startsWith('| Game type |'))
  assert(table, 'Missing game type table')
  const rows = table.trim().split('\n').slice(2)
  assert(rows.length)
  const names = new Set()
  for (const row of rows) {
    const cells = row.split('|').slice(1, -1).map(cell => cell.trim())
    assert.equal(cells.length, 4, row)
    assert(cells.every(Boolean), row)
    assert.match(cells[2], /\]\([\w-]+\.md(?:#[^)]+)?\)/)
    const name = cells[0].toLowerCase()
    assert(!names.has(name), 'Duplicate game type: ' + name)
    names.add(name)
  }
})
