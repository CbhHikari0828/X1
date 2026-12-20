import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { binarySearch, insertionSort } from '../src/algorithms/arrayLessons.js'

for (const lesson of [binarySearch, insertionSort]) {
  test(lesson.id + ' keeps highlights and independent snapshots aligned in both languages', () => {
    const lines = lesson.code.split('\n')
    assert.ok(lines.length <= 13)
    assert.equal(lesson.examples.length, 3)
    for (const example of lesson.examples) {
      const input = structuredClone(example)
      const en = lesson.trace(input, 'en')
      const zh = lesson.trace(input, 'zh')
      assert.deepEqual(input, example)
      assert.notEqual(lesson.describe(input, 'en'), lesson.describe(input, 'zh'))
      assert.equal(en.length, zh.length)
      assert.equal(new Set(en.map(step => step.values)).size, en.length)
      for (const [i, step] of en.entries()) {
        const { title, text, ...frame } = step
        const { title: zhTitle, text: zhText, ...zhFrame } = zh[i]
        assert.deepEqual(frame, zhFrame)
        assert.notEqual(step.values, input.values)
        assert.match(title, /[A-Za-z]/)
        assert.match(zhTitle, /\p{Script=Han}/u)
        assert.match(text, /\d/)
        assert.match(zhText, /\d/)
        assert.doesNotMatch(text + zhText, /undefined|NaN/)
        assert.ok(step.lines.length && step.lines.every(n => lines[n - 1]?.trim()))
      }
    }
  })
}

test('binary search narrows inclusive bounds and agrees with the displayed code', () => {
  const search = runInNewContext('(' + binarySearch.code + ')')
  const [first, miss, hit] = binarySearch.examples
  const start = binarySearch.trace(first, 'en')[0]
  assert.equal(start.mid, 4)
  assert.notEqual(start.values[start.mid], first.target)
  assert.ok(!miss.values.includes(miss.target))
  assert.ok(hit.values.includes(hit.target))
  for (const values of [[], [4], [1, 4, 9, 12], ...binarySearch.examples.map(e => e.values)]) {
    for (const target of [...values, -1, 17, 100]) {
      const steps = binarySearch.trace({ values, target }, 'en')
      let left = 0
      let right = values.length - 1
      for (const step of steps) {
        assert.deepEqual(step.values, values)
        assert.equal(step.left, left)
        assert.equal(step.right, right)
        if (step.mid === -1) continue
        assert.equal(step.mid, Math.floor((left + right) / 2))
        if (values[step.mid] < target) left = step.mid + 1
        if (values[step.mid] > target) right = step.mid - 1
      }
      const end = steps.at(-1)
      assert.equal(end.found, values.includes(target))
      assert.equal(end.mid, values.indexOf(target))
      assert.equal(end.mid, search(values, target))
      if (!end.found) assert.ok(end.left > end.right)
    }
  }
})

test('insertion sort swaps adjacent bars, preserves ties and agrees with the displayed code', () => {
  const sort = runInNewContext('(' + insertionSort.code + ')')
  const ascending = (a, b) => a - b
  for (const values of [[], [9], [-2, 0, -2, 1], [1, 2, 3], ...insertionSort.examples.map(e => e.values)]) {
    const steps = insertionSort.trace({ values }, 'zh')
    assert.equal(new Set(steps.map(step => step.order)).size, steps.length)
    if (values.length > 1) {
      assert.equal(steps[0].active, 1)
      assert.equal(steps[0].compare, 0)
    }
    const order = values.map((_, i) => i)
    for (const step of steps) {
      assert.deepEqual(step.order, order)
      assert.deepEqual(step.values, order.map(i => values[i]))
      const prefix = step.values.slice(0, step.sorted)
      assert.deepEqual(prefix, [...prefix].sort(ascending))
      const { active, compare } = step
      if (compare === -1) continue
      assert.equal(compare, active - 1)
      if (step.values[compare] > step.values[active]) {
        const left = order[compare]
        order[compare] = order[active]
        order[active] = left
      }
    }
    const end = steps.at(-1)
    assert.equal(end.active, -1)
    assert.equal(end.compare, -1)
    assert.equal(end.sorted, values.length)
    assert.deepEqual(end.values, [...values].sort(ascending))
    assert.deepEqual(end.values, sort([...values]))
    assert.deepEqual(end.order, values.map((_, i) => i).sort((a, b) => values[a] - values[b]))
  }
})
