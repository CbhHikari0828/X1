import test from 'node:test'
import assert from 'node:assert/strict'
import { createCatalog, jvmEntry } from '../src/algorithms/catalog.js'
import { createLesson, phases, graph } from '../src/algorithms/jvm/timeline.js'

test('JVM can be discovered in either language, including by subsystem', () => {
  const { findLessons } = createCatalog([jvmEntry])
  for (const q of ['Java virtual machine', 'JVM', '类加载', '操作数栈', 'JIT', '垃圾回收', 'GC']) {
    assert.equal(findLessons(q)[0]?.id, 'jvm')
  }
})

test('all JVM chapter positions and selected lines survive changing the input, language and root', () => {
  const baseline = createLesson({}).steps.map(s => s.phase)
  assert.deepEqual([...new Set(baseline)], phases.map(([key]) => key))
  for (const locale of ['en', 'zh']) {
    for (const retain of [false, true]) {
      for (const input of [-5, -2, 0, 5]) {
        const { source, steps } = createLesson({ locale, retain, input })
        assert.deepEqual(steps.map(s => s.phase), baseline)
        for (const s of steps) {
          assert.ok(s.title && s.text && !s.text.includes('undefined'))
          if (s.line) assert.ok((s.algorithm ?? source).split('\n')[s.line - 1]?.trim())
        }
        assert.equal(steps.find(s => s.phase === 'gc').value, input + 2)
      }
    }
  }
})

test('the illustrative collector traces only reachable objects and sweeps the unrooted cycle', () => {
  for (const retain of [false, true]) {
    const steps = createLesson({ retain }).steps.filter(s => s.phase === 'gc')
    const final = steps.at(-1)
    assert.deepEqual(final.removed, retain ? ['C', 'D'] : ['#1', 'C', 'D'])
    assert.deepEqual(final.frontier, [])
    assert.equal(final.marked.includes('#1'), retain)
    assert.deepEqual([...final.removed, ...final.marked].sort(), Object.keys(graph).sort())
    for (const [i, step] of steps.entries()) {
      assert.ok(step.frontier.every(id => step.marked.includes(id)))
      assert.ok(!step.marked.includes('C') && !step.marked.includes('D'))
      if (i) assert.ok(steps[i-1].marked.every(id => step.marked.includes(id)))
    }
  }
})
