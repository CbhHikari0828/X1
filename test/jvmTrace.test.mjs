import assert from 'node:assert/strict'
import test from 'node:test'
import { trace } from '../src/algorithms/jvm/trace.js'

// javap -c output for Demo.java (OpenJDK 17), with symbolic operands.
const instructions = [
  ['init', '<clinit>', 0, 'iconst_2', 2],
  ['init', '<clinit>', 1, 'putstatic Demo.bias', 2],
  ['init', '<clinit>', 4, 'return', 2],
  ['main', 'main', 0, 'iconst_1', 10],
  ['main', 'main', 1, 'newarray int', 10],
  ['main', 'main', 3, 'astore_1', 10],
  ['main', 'main', 4, 'aload_1', 11],
  ['main', 'main', 5, 'iconst_0', 11],
  ['main', 'main', 6, 'iconst_5', 11],
  ['call', 'main', 7, 'invokestatic Demo.add', 11],
  ['call', 'add', 0, 'iload_0', 6],
  ['call', 'add', 1, 'getstatic Demo.bias', 6],
  ['call', 'add', 4, 'iadd', 6],
  ['call', 'add', 5, 'ireturn', 6],
  ['return', 'main', 10, 'iastore', 11],
  ['return', 'main', 11, 'aconst_null', 12],
  ['return', 'main', 12, 'putstatic Demo.saved', 12],
  ['return', 'main', 15, 'getstatic System.out', 13],
  ['return', 'main', 18, 'aload_1', 13],
  ['return', 'main', 19, 'iconst_0', 13],
  ['return', 'main', 20, 'iaload', 13],
  ['return', 'main', 21, 'invokevirtual PrintStream.println', 13],
  ['return', 'main', 24, 'return', 14],
]

test('the default trace follows the byte offsets and source lines of Demo', () => {
  const { source, steps } = trace()
  assert.deepEqual(steps.map(s => [s.phase, s.method, s.pc, s.op, s.line]), instructions)
  const lines = source.split('\n').map(line => line.trim())
  assert.equal(lines[1], 'static int bias = 2;')
  assert.equal(lines[5], 'return x + bias;')
  assert.deepEqual(lines.slice(9, 14), [
    'int[] box = new int[1];', 'box[0] = add(5);', 'saved = null;', 'System.out.println(box[0]);', '}',
  ])
  assert.equal(steps.at(-1).output, 7)
})

test('each snapshot shows the completed instruction, including calls and returns', () => {
  const { steps } = trace()
  const stacks = steps.map(s => s.frames.map(f => f.stack))
  assert.deepEqual(stacks, [
    [[2]], [[]], [],
    [[1]], [['#1']], [[]], [['#1']], [['#1', 0]], [['#1', 0, 5]],
    [['#1', 0], []], [['#1', 0], [5]], [['#1', 0], [5, 2]], [['#1', 0], [7]], [['#1', 0, 7]],
    [[]], [['null']], [[]], [['out']], [['out', '#1']], [['out', '#1', 0]], [['out', 7]], [[]], [],
  ])
  for (const [i, step] of steps.entries()) {
    assert.equal(step.bias, i < 1 ? 0 : 2)
    assert.equal(step.heap, i < 4 ? null : i < 14 ? 0 : 7)
    assert.equal(step.output, i < 21 ? null : 7)
    assert.equal(step.saved, 'null')
    for (const [position, frame] of step.frames.entries()) {
      assert.equal(frame.name, i < 2 ? '<clinit>' : position === 0 ? 'main' : 'add')
      const locals = { '<clinit>': [], main: ['args', i < 5 ? '—' : '#1'], add: [5] }
      assert.deepEqual(frame.locals, locals[frame.name])
    }
  }
  const frames = steps.flatMap(s => s.frames)
  for (const part of ['stack', 'locals']) {
    assert.equal(new Set(frames.map(f => f[part])).size, frames.length)
  }
})

test('literal encoding shifts later main PCs, and the saved reference does not affect output', () => {
  const literals = ['bipush -5', 'bipush -4', 'bipush -3', 'bipush -2', 'iconst_m1',
    'iconst_0', 'iconst_1', 'iconst_2', 'iconst_3', 'iconst_4', 'iconst_5']
  for (let input = -5; input <= 5; input++) {
    for (const retain of [true, false]) {
      const { source, steps } = trace({ input, retain })
      assert.ok(source.includes(`box[0] = add(${input});`))
      assert.ok(source.includes(`saved = ${retain ? 'box' : 'null'};`))
      assert.equal(steps[8].op, literals[input + 5])
      assert.deepEqual(steps[9].frames[1].locals, [input])
      assert.deepEqual(steps[13].frames[0].stack, ['#1', 0, input + 2])
      assert.equal(steps[15].op, retain ? 'aload_1' : 'aconst_null')
      assert.deepEqual(steps[15].frames[0].stack, [retain ? '#1' : 'null'])
      for (const [i, step] of steps.entries()) {
        const [, method, pc] = instructions[i]
        assert.equal(step.pc, input < -1 && method === 'main' && pc > 6 ? pc + 1 : pc)
        assert.equal(step.saved, retain && i >= 16 ? '#1' : 'null')
        if (i >= 14) assert.equal(step.heap, input + 2)
        if (i >= 21) assert.equal(step.output, input + 2)
      }
    }
  }
})

test('localization only changes titles and explanations', () => {
  for (const options of [{ input: -3, retain: true }, { input: 5, retain: false }]) {
    const en = trace(options)
    const zh = trace({ ...options, locale: 'zh' })
    assert.equal(en.source, zh.source)
    assert.equal(en.steps.length, zh.steps.length)
    for (const [i, { title, text, ...state }] of en.steps.entries()) {
      const { title: zhTitle, text: zhText, ...zhState } = zh.steps[i]
      assert.deepEqual(zhState, state)
      for (const label of [title, text]) assert.match(label, /[a-zA-Z]/)
      for (const label of [zhTitle, zhText]) assert.match(label, /\p{Script=Han}/u)
      assert.doesNotMatch(text + zhText, /undefined|NaN/)
    }
  }
})

test('rejects inputs outside the lesson range before generating bytecode', () => {
  for (const input of [-6, 6, 1.5, '3', NaN]) assert.throws(() => trace({ input }), RangeError)
})
