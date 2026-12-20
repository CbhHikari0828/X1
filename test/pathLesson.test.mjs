import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { shortestPath } from '../src/algorithms/pathLesson.js'

const solve = runInNewContext('(' + shortestPath.code + ')')
const codeLines = shortestPath.code.split('\n')

function adjacent(a, b, cols) {
  return Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) === 1
}

test('each maze advances one BFS layer at a time, with the same frames in both languages', () => {
  for (const input of shortestPath.examples) {
    const en = shortestPath.trace(input, 'en')
    const zh = shortestPath.trace(input, 'zh')
    assert.equal(en.length, zh.length)
    const visited = []
    let layer = [input.start]
    for (const [i, step] of en.entries()) {
      const { title, text, ...frame } = step
      const { title: zhTitle, text: zhText, ...zhFrame } = zh[i]
      assert.deepEqual(frame, zhFrame)
      assert.ok(title && zhTitle && title !== zhTitle)
      assert.ok(/\d/.test(text) && /\d/.test(zhText) && text !== zhText)
      assert.ok(frame.lines.length && frame.lines.every(n => codeLines[n - 1]?.trim()))
      if (i === en.length - 1) {
        assert.deepEqual(frame.frontier, [])
        assert.deepEqual(frame.visited, visited)
        break
      }
      assert.equal(frame.distance, i)
      assert.deepEqual(frame.path, [])
      assert.deepEqual(new Set(frame.frontier), new Set(layer))
      visited.push(...frame.frontier)
      assert.deepEqual(frame.visited, visited)
      assert.equal(visited.length, new Set(visited).size)
      layer = Array.from({ length: input.rows * input.cols }, (_, cell) => cell)
        .filter(cell => !visited.includes(cell) && !input.walls.includes(cell) &&
          layer.some(from => adjacent(from, cell, input.cols)))
    }
  }
})

test('the displayed BFS code and the animation agree on both shortest paths and the unreachable goal', () => {
  assert.equal(shortestPath.examples.length, 3)
  for (const [i, input] of shortestPath.examples.entries()) {
    const { path, distance, visited } = shortestPath.trace(input, 'en').at(-1)
    assert.deepEqual(path, [...solve(input)])
    if (i === 2) {
      assert.deepEqual(path, [])
      assert.equal(visited.length, 22)
      assert.ok(!visited.includes(input.end))
      continue
    }
    assert.equal(distance, [11, 16][i])
    assert.equal(path.length, distance + 1)
    assert.equal(path[0], input.start)
    assert.equal(path.at(-1), input.end)
    assert.ok(path.every((cell, j) => visited.includes(cell) && (!j || adjacent(cell, path[j - 1], input.cols))))
  }
})

test('a row boundary is not a shortcut and the start can already be the goal', () => {
  const maze = { rows: 2, cols: 2, start: 1, end: 2, walls: [0, 3] }
  for (const end of [1, 2]) {
    const input = { ...maze, end }
    const last = shortestPath.trace(input, 'zh').at(-1)
    assert.deepEqual(last.path, end === 1 ? [1] : [])
    assert.deepEqual(last.path, [...solve(input)])
    assert.equal(last.distance, 0)
  }
})
