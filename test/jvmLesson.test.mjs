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

test('JVM highlights point to the displayed text, expression and transferred values for every input', () => {
  function valueAt(snapshot, port) {
    const frame = snapshot.frames?.at(-1)
    if (port === 'top') return frame.stack.at(-1)
    if (port === 'local') return frame.locals.at(-1)
    if (port === 'cell') return snapshot.heap
    if (port === 'array') return snapshot.heap === null ? null : '#1'
    return snapshot[port]
  }
  for (const locale of ['en', 'zh']) {
    for (const retain of [false, true]) {
      for (let input = -5; input <= 5; input++) {
        const { source, steps } = createLesson({ locale, retain, input })
        for (const [i, step] of steps.entries()) {
          const { focus } = step
          assert.ok(step.text.includes(focus.caption), step.op)
          if (focus.source) {
            const row = (step.algorithm ?? source).split('\n')[step.line - 1]
            assert.ok(row.includes(focus.source), step.op)
          }
          if (focus.from) {
            const origin = focus.from === 'array' ? step : steps[i - 1]
            assert.equal(focus.value, valueAt(origin, focus.from), step.op)
            assert.equal(focus.value, valueAt(step, focus.to), step.op)
          }
          if (step.frontier?.length) assert.deepEqual(focus.nodes, step.frontier)
          if (step.removed?.length) assert.deepEqual(focus.nodes, step.removed)
        }
      }
    }
  }
})

test('highlights distinguish the index, argument and field even when their values coincide', () => {
  const { steps } = createLesson({ input: 0 })
  const firstIndex = steps.findIndex(s => s.op === 'iconst_0')
  assert.equal(steps[firstIndex].focus.source, '[0]')
  assert.equal(steps[firstIndex + 1].focus.source, 'add(0)')
  const read = createLesson({ input: 2 }).steps.find(s => s.op === 'getstatic Demo.bias')
  assert.deepEqual(read.frames.at(-1).stack, [2, 2])
  assert.deepEqual(read.focus, { caption: 'Demo.bias', source: 'bias', from: 'bias', to: 'top', value: 2 })
})
