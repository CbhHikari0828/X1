// One cue per slide. Ports identify locations, not values: the argument,
// the array index and the field may all contain the same integer.
function instructionFocus(step, prev) {
  const before = prev.frames?.at(-1)?.stack ?? []
  const after = step.frames.at(-1)?.stack ?? []
  const top = after.at(-1)
  const op = step.op.split(' ')[0]
  switch (op) {
    case 'newarray':
      return { caption: '#1', source: 'new int[1]', from: 'array', to: 'top', value: top }
    case 'astore_1':
      return { caption: 'box', source: 'box', from: 'top', to: 'local', value: before.at(-1) }
    case 'aload_1':
      return { caption: 'box', source: 'box', from: 'local', to: 'top', value: top }
    case 'iload_0':
      return { caption: 'x', source: 'x', from: 'local', to: 'top', value: top }
    case 'invokestatic':
      return { caption: 'add', source: 'add', from: 'top', to: 'local', value: before.at(-1) }
    case 'ireturn':
      return { caption: String(top), source: 'return', from: 'top', to: 'top', value: top }
    case 'getstatic':
      return step.op.endsWith('.bias')
        ? { caption: 'Demo.bias', source: 'bias', from: 'bias', to: 'top', value: top }
        : { caption: 'System.out', source: 'System.out', to: 'top' }
    case 'putstatic': {
      const field = step.op.endsWith('.bias') ? 'bias' : 'saved'
      return { caption: 'Demo.' + field, source: field, from: 'top', to: field, value: before.at(-1) }
    }
    case 'iaload':
      return { caption: 'box[0]', source: 'box[0]', from: 'cell', to: 'top', value: top }
    case 'iastore':
      return { caption: 'box[0]', source: 'box[0]', from: 'top', to: 'cell', value: step.heap }
    case 'iadd':
      return { caption: before.join(' + ') + ' = ' + top, source: 'x + bias', to: 'top' }
    case 'invokevirtual':
      return { caption: 'println', source: 'println', to: 'output' }
    case 'return':
      return step.method === 'main' ? { caption: 'Demo.saved', to: 'saved' } : { caption: 'main' }
    default: {
      // On the assignment line, add(0) is distinct from the earlier box[0].
      const argument = step.line === 11 && after.length === 3
      const source = argument ? 'add(' + top + ')' : op === 'iconst_0' ? '[0]' : String(top)
      return { caption: String(top), source, to: 'top' }
    }
  }
}

export function slideFocus(step, prev, zh) {
  if (step.phase === 'gc') {
    const { stage, retain, frontier, removed } = step
    return [
      { caption: 'A → B', source: 'roots()', nodes: ['A', 'B'] },
      { caption: retain ? '#1' : zh ? '先标记 A' : 'Only A', source: 'set(frontier)', nodes: frontier },
      { caption: 'B', source: 'marked.add(ref)', nodes: frontier },
      { caption: zh ? 'C 和 D' : 'C and D', source: 'frontier', nodes: ['C', 'D'] },
      { caption: removed.join(zh ? '、' : ', '), source: 'reclaim(obj)', nodes: removed },
    ][stage]
  }
  if (step.phase === 'load') {
    return [
      { caption: 'Demo.java', source: 'Demo' },
      { caption: 'Demo', source: 'Demo' },
      { caption: 'iadd', source: '+' },
      { caption: 'bias', source: 'bias' },
      { caption: 'Demo.add', source: 'add' },
    ][step.stage]
  }
  if (step.phase === 'jit') {
    return [
      { caption: 'add', source: 'x + bias' },
      { caption: 'C1', source: 'x + bias' },
      { caption: 'bias', source: 'bias' },
      { caption: zh ? '解释执行' : 'interpreter' },
    ][step.stage]
  }
  return instructionFocus(step, prev)
}
