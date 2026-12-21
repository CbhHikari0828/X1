// The operands shown here use symbolic names in place of constant-pool indices.
// Instruction widths and stack effects follow JVMS §6.5.
const widths = { newarray: 2, bipush: 2, getstatic: 3, putstatic: 3, invokestatic: 3, invokevirtual: 3 }

function frame(name, locals = []) {
  return { name, locals, stack: [], pc: 0 }
}

export function trace({ input = 5, retain = false, locale = 'en' } = {}) {
  if (!Number.isInteger(input) || input < -5 || input > 5) {
    throw new RangeError('Expected an integer from -5 to 5.')
  }
  const source = `public class Demo {
  static int bias = 2;
  static int[] saved;

  static int add(int x) {
    return x + bias;
  }

  public static void main(String[] args) {
    int[] box = new int[1];
    box[0] = add(${input});
    saved = ${retain ? 'box' : 'null'};
    System.out.println(box[0]);
  }
}`
  const steps = []
  const frames = [frame('<clinit>')]
  const arrays = {}
  let phase = 'init'
  let bias = 0
  let saved = 'null'
  let output = null

  // The offset belongs to the executing method, even if this instruction
  // creates or removes a frame. The diagram shows the resulting state.
  function step(line, op, execute, enTitle, enText, zhTitle, zhText) {
    const current = frames.at(-1)
    const { name: method, pc } = current
    current.pc += widths[op.split(' ')[0]] ?? 1
    execute(current.stack, current.locals)
    steps.push({
      phase, method, pc, op, line,
      title: locale === 'zh' ? zhTitle : enTitle,
      text: locale === 'zh' ? zhText : enText,
      frames: frames.map(({ name, locals, stack }) => ({ name, locals: [...locals], stack: [...stack] })),
      bias, saved, heap: arrays['#1']?.[0] ?? null, output,
    })
  }

  step(2, 'iconst_2', stack => stack.push(2),
    'Push the initial value', 'The class initializer pushes 2 onto its operand stack. The field bias still holds its default value of 0.',
    '压入初始值', '类初始化方法把常量 2 压入操作数栈。此时字段 bias 仍是默认值 0。')
  step(2, 'putstatic Demo.bias', stack => { bias = stack.pop() },
    'Write the static field', 'Pop 2 and store it in Demo.bias. The field now holds the value that add will read.',
    '写入静态字段', '弹出 2 并写入 Demo.bias。稍后 add 会从这个字段读取加数。')
  step(2, 'return', () => frames.pop(),
    'Finish initialization', 'The initializer returns without a value and its frame is removed. Demo is ready for main.',
    '完成类初始化', '类初始化方法没有返回值，执行完后移除它的栈帧。接下来可以进入 main。')

  phase = 'main'
  frames.push(frame('main', ['args', '—']))
  step(10, 'iconst_1', stack => stack.push(1),
    'Set the array length', 'The new main frame holds args in local slot 0. Push 1 for the length of the array.',
    '指定数组长度', 'main 的新栈帧把参数 args 放在局部变量槽 0。将数组长度 1 压栈。')
  step(10, 'newarray int', stack => {
    arrays['#1'] = Array(stack.pop()).fill(0)
    stack.push('#1')
  },
    'Allocate the array', 'Pop the length and allocate an int array on the heap. Its only element starts at 0 and its reference #1 goes on the stack.',
    '分配数组', '弹出长度，在堆中分配 int 数组。唯一的元素初始值为 0，压栈的是数组引用 #1。')
  step(10, 'astore_1', (stack, locals) => { locals[1] = stack.pop() },
    'Assign box', 'Move #1 from the stack into local slot 1, where main keeps box. The array stays on the heap.',
    '给 box 赋值', '弹出 #1，存入 main 的局部变量槽 1，也就是 box。数组仍在堆中。')
  step(11, 'aload_1', (stack, locals) => stack.push(locals[1]),
    'Select the destination', 'Copy the reference from box onto the stack so the later store knows which array to update.',
    '选中目标数组', '将 box 中的引用 #1 复制到操作数栈，稍后的写入指令需要它来定位数组。')
  step(11, 'iconst_0', stack => stack.push(0),
    'Select index 0', 'Push index 0 above #1. Both operands will wait here while the right side of the assignment runs.',
    '选中下标 0', '在 #1 上方压入下标 0。计算赋值语句右侧的表达式时，引用和下标会留在栈上。')
  const literal = input < -1 ? `bipush ${input}` : input === -1 ? 'iconst_m1' : `iconst_${input}`
  step(11, literal, stack => stack.push(input),
    'Push the argument', input < -1
      ? `bipush reads the signed byte ${input} and pushes it as an int for add. This instruction occupies 2 bytes.`
      : `The opcode itself encodes ${input}. Push this int as the argument for add.`,
    '压入实参', input < -1
      ? `bipush 将有符号字节 ${input} 扩展为 int 并压栈，作为 add 的实参。这条指令占 2 字节。`
      : `操作码本身就表示常量 ${input}。将这个 int 压栈，作为 add 的实参。`)

  phase = 'call'
  step(11, 'invokestatic Demo.add', stack => frames.push(frame('add', [stack.pop()])),
    'Call add', `Move ${input} into local slot 0 of a new add frame. This static call needs no receiver, so #1 and index 0 remain in main.`,
    '调用 add', `将 ${input} 转入 add 新栈帧的局部变量槽 0。静态调用无需接收者，#1 和下标 0 留在 main 的栈中。`)
  step(6, 'iload_0', (stack, locals) => stack.push(locals[0]),
    'Load x', `Copy x = ${input} from local slot 0 onto the operand stack of add. The local value is unchanged.`,
    '读取参数 x', `从局部变量槽 0 取出 x 的值 ${input}，复制到 add 的操作数栈上。槽中的值保持不变。`)
  step(6, 'getstatic Demo.bias', stack => stack.push(bias),
    'Read bias', `Push the current value of Demo.bias, ${bias}, above x. Both operands are now ready for addition.`,
    '读取静态字段', `将 Demo.bias 的当前值 ${bias} 压到 x 上方。加法所需的两个操作数都已就位。`)
  const sum = input + bias
  step(6, 'iadd', stack => {
    const right = stack.pop()
    const left = stack.pop()
    stack.push(left + right)
  },
    'Add the integers', `Pop both ints and push their sum, ${input} + ${bias} = ${sum}. The result is still in the add frame.`,
    '整数相加', `弹出两个 int，计算 ${input} + ${bias} = ${sum}，把结果压回 add 的操作数栈。`)
  step(6, 'ireturn', stack => {
    const result = stack.pop()
    frames.pop()
    frames.at(-1).stack.push(result)
  },
    'Return to main', `The add frame returns ${sum} and disappears. The result lands above #1 and index 0 on the main stack.`,
    '返回 main', `add 返回 ${sum}，随后移除它的栈帧。结果压到 main 的操作数栈顶，下方是 #1 和下标 0。`)

  phase = 'return'
  step(11, 'iastore', stack => {
    const value = stack.pop()
    const index = stack.pop()
    const ref = stack.pop()
    arrays[ref][index] = value
  },
    'Write the element', `Pop the value ${sum}, index 0 and array reference #1. Store ${sum} in box[0] on the heap.`,
    '写入数组元素', `依次弹出值 ${sum}、下标 0 和数组引用 #1，把 ${sum} 写入堆中的 box[0]。`)
  if (retain) {
    step(12, 'aload_1', (stack, locals) => stack.push(locals[1]),
      'Copy the reference', 'Load #1 from box again. The next instruction will store this reference without copying the array.',
      '复制数组引用', '再次从 box 读取引用 #1 并压栈。下条指令会保存这份引用，数组本身不会被复制。')
    step(12, 'putstatic Demo.saved', stack => { saved = stack.pop() },
      'Keep the array in saved', 'Pop #1 into Demo.saved. The static field and the local variable box now refer to the same array.',
      '保留静态引用', '弹出 #1 并写入 Demo.saved。静态字段和局部变量 box 现在指向同一个数组。')
  } else {
    step(12, 'aconst_null', stack => stack.push('null'),
      'Push null', 'The assignment to saved needs a reference value. Push null while box continues to hold #1.',
      '压入空引用', '给 saved 赋值需要一个引用值。将 null 压栈，局部变量 box 仍然持有 #1。')
    step(12, 'putstatic Demo.saved', stack => { saved = stack.pop() },
      'Write null to saved', 'Pop null into Demo.saved. The field stays null, and main can still read the array through box.',
      '写入空引用', '弹出 null 并写入 Demo.saved。这个字段仍是 null，main 仍可通过 box 访问数组。')
  }
  step(13, 'getstatic System.out', stack => stack.push('out'),
    'Load the print stream', 'Push the PrintStream reference from System.out. The instance method println needs it as the receiver.',
    '读取输出流', '从 System.out 读取 PrintStream 引用并压栈。实例方法 println 需要这个引用作为接收者。')
  step(13, 'aload_1', (stack, locals) => stack.push(locals[1]),
    'Load box for reading', 'Copy #1 from local slot 1 above out. This reads box independently of the static field saved.',
    '加载待读取的数组', '从局部变量槽 1 复制 #1，压到 out 上方。这里通过 box 读取数组，与静态字段 saved 无关。')
  step(13, 'iconst_0', stack => stack.push(0),
    'Select the first element', 'Push index 0. The array reference and index are now on top, with out waiting underneath.',
    '选中首个元素', '压入下标 0。栈顶的两个操作数是数组引用和下标，输出流引用 out 留在下方。')
  step(13, 'iaload', stack => {
    const index = stack.pop()
    const ref = stack.pop()
    stack.push(arrays[ref][index])
  },
    'Read the array element', `Pop index 0 and #1, then push box[0] = ${sum}. The stack now holds out and the integer to print.`,
    '读取数组元素', `弹出下标 0 和 #1，读取 box[0] 并将值 ${sum} 压栈。栈中剩下 out 和待打印的整数。`)
  step(13, 'invokevirtual PrintStream.println', stack => {
    output = stack.pop()
    stack.pop()
  },
    'Print the result', `println consumes out and ${sum}, prints ${sum} and returns void. This view skips the library’s internal steps.`,
    '打印结果', `调用 println 时取走 out 和 ${sum}，输出 ${sum} 后无返回值。这里省略标准库内部的步骤。`)
  step(14, 'return', () => frames.pop(),
    'Finish main', `main returns void. Its frame and local variables disappear, while Demo.saved still holds ${saved}.`,
    '结束 main', `main 没有返回值。它的栈帧和局部变量一起移除，Demo.saved 的值仍是 ${saved}。`)
  return { source, steps }
}
