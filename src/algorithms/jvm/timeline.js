import { trace } from './trace.js'
import { slideFocus } from './focus.js'

export const phases = [
  ['load', 'Compile & load', '编译与加载'],
  ['init', 'Initialize', '类初始化'],
  ['main', 'Allocate', '数组分配'],
  ['call', 'Call', '方法调用'],
  ['return', 'Return & print', '返回与输出'],
  ['gc', 'Garbage collection', '垃圾回收'],
  ['jit', 'JIT compilation', '即时编译'],
]

function startup(zh) {
  return [
    {
      op: 'javac Demo.java', line: 1,
      title: zh ? '从源文件到字节码' : 'From source to bytecode',
      text: zh ? 'Java 虚拟机（JVM）负责执行字节码。先用 JDK 中的 javac 编译 Demo.java，得到带有常量池、字段和方法字节码的 Demo.class。此时 main 还没有运行。'
        : 'The Java Virtual Machine (JVM) executes bytecode. First, javac in the JDK turns Demo.java into Demo.class, containing a constant pool, fields and method code. No Java statement in main has run yet.',
    },
    {
      op: 'java Demo', line: 1,
      title: zh ? '启动虚拟机，加载 Demo' : 'Start the JVM and load Demo',
      text: zh ? '启动器指定主类 Demo。这里由应用类加载器根据类名找到二进制表示，虚拟机据此创建类，并建立运行时常量池。相同类名由不同的定义加载器加载时代表不同的类型。'
        : 'The launcher names Demo as the entry class. Here the application class loader finds its bytes. The JVM creates the class and its runtime constant pool. A class name and its defining loader together identify the type.',
    },
    {
      op: 'Demo.class  ·  Code', line: 6,
      title: zh ? '验证指令和类型' : 'Verify instructions and types',
      text: zh ? '链接从验证开始。验证器会检查控制流、局部变量和操作数栈的类型。例如 iadd 要求栈顶是两个 int，不能把数组引用当作整数相加。'
        : 'Linking starts with verification. The verifier checks control flow and the types in locals and operand stacks. For example, iadd needs two ints on top of the stack. An array reference cannot stand in for one.',
    },
    {
      op: 'bias = 0   ·   saved = null', line: 2,
      title: zh ? '为静态字段准备默认值' : 'Prepare the static fields',
      text: zh ? '准备阶段为静态字段分配存储并赋默认值。int 类型的 bias 先是 0，引用类型的 saved 是 null。源码中的 bias = 2 要等到类初始化时才执行。'
        : 'Preparation allocates storage for the static fields. The int bias starts at 0 and the reference saved starts at null. The assignment of 2 is still waiting for class initialization.',
    },
    {
      op: 'Demo.add  ·  (I)I', line: 11,
      title: zh ? '解析方法的符号引用' : 'Resolve a symbolic reference',
      text: zh ? '常量池用类名、方法名和描述符指代 Demo.add。(I)I 表示接收一个 int，返回一个 int。JVM 可以在链接时解析，也可以推迟到指令首次使用该引用时。'
        : 'The constant pool names Demo.add with descriptor (I)I, meaning one int argument and an int result. Resolution looks up the actual method. A JVM may do this now or defer it until first use.',
    },
  ].map((step, stage) => ({ ...step, phase: 'load', stage }))
}

// Simulated root edges represent a still-running VM. #1 is the int[] from Demo.
// A and B model other live objects. C and D refer only to each other.
export const graph = { '#1': [], A: ['B'], B: [], C: ['D'], D: ['C'] }
const algorithm = `frontier = roots()
marked = set(frontier)
while frontier:
  next = []
  for obj in frontier:
    for ref in obj.references:
      if ref not in marked:
        marked.add(ref)
        next.append(ref)
  frontier = next
for obj in heap:
  if obj not in marked:
    reclaim(obj)`

function collect(zh, result) {
  const retain = result.saved === '#1'
  const roots = retain ? ['A', '#1'] : ['A']
  const marked = new Set()
  const steps = []
  function snapshot(line, frontier, title, text, removed = []) {
    steps.push({ phase: 'gc', stage: steps.length, op: 'Mark & sweep', title, text, algorithm,
      line, retain, value: result.heap, marked: [...marked], frontier, removed })
  }
  snapshot(1, [],
    zh ? '栈帧消失之后' : 'After the frame disappears',
    zh ? '假设 JVM 仍在运行，Demo 类仍存活。main 的局部引用已消失。为演示回收，另加一条从其他根出发的 A → B 链和一对互相引用的 C、D。这里只模拟一次标记清除。'
      : 'Assume the VM is still running and Demo stays live. The main frame is gone. For this mark-and-sweep example we add a rooted chain A → B and a separate cycle C ↔ D.')
  for (const root of roots) marked.add(root)
  snapshot(2, roots,
    zh ? '从根引用出发' : 'Start at the roots',
    retain
      ? (zh ? '存活的 Demo 类通过 saved 持有 #1，其他根指向 A。把 #1 和 A 标记为可达，放入待扫描集合。'
        : 'The live class Demo holds #1 through saved. Another root points to A. Mark both and queue them for scanning.')
      : (zh ? 'saved 是 null，其他根只指向 A。此时先标记 A，扫描它的出边才能知道还有谁可达。'
        : 'The saved field is null. Only A is directly reachable from the other root. Scan its outgoing references before deciding what can be collected.'))
  let frontier = roots
  while (frontier.length) {
    const next = []
    for (const object of frontier) {
      for (const ref of graph[object]) {
        if (marked.has(ref)) continue
        marked.add(ref)
        next.push(ref)
      }
    }
    frontier = next
    if (frontier.length) {
      snapshot(8, frontier, zh ? '沿引用发现 B' : 'Follow A to B',
        zh ? '扫描 A 时发现了 B。先标记再入队，可以避免在环中重复访问。#1 是基本类型数组，内部的 int 值不会继续指向其他对象。'
          : 'Scanning A reveals B. Mark before enqueueing so cycles cannot cause repeat visits. The int stored in array #1 is a primitive and cannot lead to another object.')
    } else {
      snapshot(10, [], zh ? '找出没有根路径的环' : 'Identify the isolated cycle',
        zh ? 'B 没有新的出边，待扫描集合为空。C 和 D 虽然互相持有引用，但从任何根都走不到它们。可达性分析能识别这样的孤立环。'
          : 'B has no outgoing edges and the worklist is empty. C and D point to each other, but neither has a path from a root. Tracing detects this isolated cycle.')
    }
  }
  const removed = Object.keys(graph).filter(id => !marked.has(id))
  snapshot(13, [], zh ? '清除未标记的对象' : 'Sweep unmarked objects',
    zh ? '本轮模拟回收 ' + removed.join('、') + '。' + (retain ? '#1 仍被 saved 持有。' : '#1 已经不可达。') + '切换「保留静态引用」比较结果。实际 JVM 自行决定是否、何时回收。'
      : 'This sweep frees ' + removed.join(', ') + '. ' + (retain ? 'The saved field keeps #1 alive.' : 'Array #1 is unreachable.') + ' Toggle the static reference to compare. A real JVM chooses if and when to collect.', removed)
  return steps
}

function compilation(zh) {
  return [
    ['Interpreter', zh ? '如果反复执行 add 呢？' : 'What if add ran repeatedly?',
      zh ? '独立对照实验。刚才的程序只调用一次 add。现在假设在长时间运行的服务里反复调用它，观察 HotSpot 可能采取的一条执行路径。'
        : 'A separate thought experiment. Demo only called add once. Imagine a long-running service calling it repeatedly. This is one possible HotSpot execution path.'],
    ['C1', zh ? '快速编译与采样' : 'Compile quickly and profile',
      zh ? '解释器积累调用和循环回边等信息。分层编译策略可能让 C1 先生成机器码，部分层级还会继续记录执行剖面。没有适用于所有程序的固定次数。'
        : 'HotSpot tracks activity such as calls and loop backedges. It may use C1 to generate machine code quickly. Some tiers keep collecting profiles. No single call count applies to all programs.'],
    ['C2', zh ? '根据热点优化机器码' : 'Optimize a hot path',
      zh ? 'C2 可能把 add 内联进调用者，减少调用开销。bias 是可变的静态字段，不能无条件替换为常量 2。编译后的指令放入代码缓存。'
        : 'C2 may inline add into its caller, avoiding call overhead. The mutable static field bias cannot unconditionally become a constant 2. The generated instructions live in the code cache.'],
    ['Deoptimization', zh ? '假设失效时回到解释执行' : 'When an assumption fails',
      zh ? '更一般的例子是虚调用只见过一种接收者。若新的类型使优化假设失效，HotSpot 可以重建逻辑栈帧，回到解释执行并重新收集信息。这个分支不一定发生。'
        : 'For example, a virtual call might have seen just one receiver type. A new type can invalidate a speculation. HotSpot can reconstruct logical frames and resume in the interpreter. This fallback is optional.'],
  ].map(([op, title, text], stage) => ({ phase: 'jit', stage, op, title, text, line: stage === 3 ? null : 6 }))
}

export function createLesson(options) {
  const zh = options.locale === 'zh'
  const { source, steps } = trace(options)
  const slides = [...startup(zh), ...steps, ...collect(zh, steps.at(-1)), ...compilation(zh)]
  return { source, steps: slides.map((step, i) => ({ ...step, focus: slideFocus(step, slides[i - 1], zh) })) }
}
