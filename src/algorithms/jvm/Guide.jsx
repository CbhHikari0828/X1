import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Plus } from 'lucide-react'
import { phases } from './timeline'
import './guide.css'

const spec = 'https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-'
const jdk = 'https://docs.oracle.com/en/java/javase/21/'
const manual = jdk + 'docs/specs/man/'

function Reading({ href, children }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={15} aria-hidden="true"/></a>
}

function ReachabilityCheck({ zh, input, retain, jump }) {
  const [answer, setAnswer] = useState(null)
  const correct = answer === retain
  return <div className="jvm-guide-test">
    <h2>{zh ? '随堂练习' : 'Check your understanding'}</h2>
    <div>
      <p className="jvm-guide-case"><code>box[0] = add({input})</code><code>saved = {retain ? 'box' : 'null'}</code></p>
      <fieldset>
        <legend>{zh
          ? '假设 main 已返回，Demo 类仍存活，也没有其他引用。还能从 GC 根找到数组 #1 吗？'
          : 'Suppose main has returned, Demo is still live and there are no other references. Can a GC root still reach array #1?'}</legend>
        {[true, false].map(value =>
          <button type="button" key={String(value)} aria-pressed={value === answer} onClick={() => setAnswer(value)}>
            {value ? (zh ? '能找到' : 'Reachable') : (zh ? '找不到' : 'Unreachable')}
          </button>
        )}
      </fieldset>
      <div role="status" aria-atomic="true">
        {answer !== null && <p>
          <strong>{correct ? (zh ? '答对了。' : 'Correct. ') : (zh ? '再看一下引用路径。' : 'Trace the references again. ')}</strong>
          {retain
            ? (zh ? 'main 的栈帧虽然已经消失，Demo.saved 仍指向 #1。' : 'The main frame is gone, but Demo.saved still points to #1. ')
            : (zh ? 'saved 为 null，持有 box 的栈帧也已消失。#1 可以被回收，实际回收时间由 JVM 决定。' : 'With saved set to null and the frame holding box gone, #1 is eligible for collection. The JVM decides when to collect it. ')}
          {zh ? '把参数改成其他整数后，数组里的值会改变，引用路径保持不变。' : 'Changing the argument changes the array element. The reference path stays the same.'}
        </p>}
      </div>
      {answer !== null && <button type="button" className="jvm-guide-jump" onClick={() => jump('gc')}>
        <ArrowUp size={16} aria-hidden="true"/>{zh ? '查看标记过程' : 'Trace the marking steps'}
      </button>}
    </div>
  </div>
}

export default function Guide({ locale, jump, input, retain }) {
  const zh = locale === 'zh'
  const result = input + 2
  const chapters = {
    load: {
      title: zh ? '两个名叫 Demo 的类，是同一个类型吗？' : 'When do two classes named Demo represent the same type?',
      content: zh ? <>
        <p>类型身份取决于二进制类名和定义它的类加载器。即使读到完全相同的 <code>Demo.class</code>，两个加载器各自定义的类也拥有独立的静态字段。</p>
        <p>发起加载与定义类可以由不同的加载器完成。默认的 <code>ClassLoader.loadClass</code> 先检查是否已加载，再委派给父加载器，最后才尝试自己查找。两个请求如果都交给同一个父加载器定义，就能共享同一个类型。</p>
        <p>链接时，验证器检查控制流和类型。解析则把常量池里的类名、方法名和描述符对应到实际方法。<code>Demo.add:(I)I</code> 中，括号内的 I 表示一个 int 参数，括号后的 I 表示返回 int。解析可以推迟到首次使用。</p>
      </> : <>
        <p>A type is identified by its binary name and defining class loader. Two loaders can each define a class from identical <code>Demo.class</code> bytes and get separate static fields.</p>
        <p>The loader that requests a class can differ from the one that defines it. By default, <code>ClassLoader.loadClass</code> checks for a loaded class, asks its parent, then tries its own search. Two requests delegated to the same defining parent can share a type.</p>
        <p>During linking, verification checks control flow and types. Resolution connects a symbolic reference to an actual method. In <code>Demo.add:(I)I</code>, the first I denotes one int parameter and the second an int result. Resolution can wait until first use.</p>
      </>,
      links: <>
        <Reading href={spec + '5.html#jvms-5.3'}>JVMS §5.3–5.4</Reading>
        <Reading href={jdk + 'docs/api/java.base/java/lang/ClassLoader.html'}>ClassLoader</Reading>
      </>,
    },
    init: {
      title: zh ? '为什么 bias 先是 0，随后才变成 2？' : 'Why does bias start at 0 and then become 2?',
      content: zh ? <>
        <p>链接的准备阶段创建静态字段，分别写入类型的默认值。此时 <code>bias</code> 是 0，<code>saved</code> 是 null。源码中的赋值还没有执行。</p>
        <p>启动器调用 <code>main</code> 前，JVM 会初始化 Demo。编译器把赋值放进类初始化方法 <code>&lt;clinit&gt;</code>。单步观察 <code>iconst_2</code>，此时 2 还在操作数栈上。直到 <code>putstatic</code> 才会改写字段。</p>
        <p>若另一个线程同时请求初始化这个类，它需要等待正在进行的初始化结束。类成功初始化后，后续调用会沿用同一份静态状态。</p>
      </> : <>
        <p>Preparation creates the static fields with their default values. At this point <code>bias</code> is 0 and <code>saved</code> is null. The source assignment has yet to run.</p>
        <p>Before the launcher calls <code>main</code>, the JVM initializes Demo. The compiler puts the assignment in <code>&lt;clinit&gt;</code>, the class initializer. Step past <code>iconst_2</code> and the 2 is still on the operand stack. Only <code>putstatic</code> updates the field.</p>
        <p>If a second thread requests initialization of the same class, it waits for the first thread to finish. Once initialization succeeds, later calls share that static state.</p>
      </>,
      links: <>
        <Reading href={spec + '5.html#jvms-5.4.2'}>JVMS §5.4.2</Reading>
        <Reading href={spec + '5.html#jvms-5.5'}>JVMS §5.5</Reading>
      </>,
    },
    main: {
      title: zh ? '数组、局部变量和类信息各放在哪里？' : 'Where do arrays, local variables and class data live?',
      content: zh ? <>
        <p>每个线程有自己的程序计数器和 JVM 栈。执行 Java 字节码时，计数器指向当前指令。每次方法调用都有独立的栈帧，里面有局部变量表、操作数栈和指向所属类运行时常量池的引用。</p>
        <p>图中 <code>main @7</code> 表示刚执行了 main 方法中偏移为 7 字节的指令。切到「字节码」可以点选指令。局部变量按槽编号，操作数从左到右排列，最右侧是栈顶。</p>
        <p>堆由线程共享。<code>newarray int</code> 取走长度 1，创建一个元素初值为 0 的数组，并把引用压栈。<code>astore_1</code> 把引用存入 main 的局部变量槽 1，也就是 <code>box</code>。图里的 #1 是为了追踪同一个数组而取的编号。</p>
        <p>规范把运行时常量池、字段和方法信息等归入共享的方法区，具体内存布局由实现决定。HotSpot 在本地内存的元空间中管理类元数据，另用代码缓存保存即时编译生成的机器码。</p>
      </> : <>
        <p>Each thread has a program counter and a JVM stack. While executing bytecode the counter points to the current instruction. Each call gets a frame with locals, an operand stack and a reference to the class’s run-time constant pool.</p>
        <p>In the diagram <code>main @7</code> identifies the instruction just executed at byte offset 7 in main. Select any row in Bytecode to jump there. Local variables have numbered slots. Read operands left to right, with the stack top on the right.</p>
        <p>Threads share the heap. <code>newarray int</code> consumes the length 1, creates an array with one zeroed element and pushes a reference. <code>astore_1</code> saves that reference in main’s local slot 1, named <code>box</code>. The diagram uses #1 to track the same array across steps.</p>
        <p>The JVM specification groups run-time constant pools and field and method data into a shared method area. Implementations choose the layout. HotSpot manages class metadata in native memory called Metaspace and stores JIT-generated machine code in a separate code cache.</p>
      </>,
      links: <>
        <Reading href={spec + '2.html#jvms-2.5'}>JVMS §2.5–2.6</Reading>
        <Reading href={jdk + 'gctuning/other-considerations.html'}>{zh ? 'HotSpot 类元数据' : 'HotSpot class metadata'}</Reading>
      </>,
    },
    call: {
      title: zh ? '调用 add 时，数组引用和下标去哪了？' : 'What happens to the array and index during add?',
      content: zh ? <>
        <p>从栈底到栈顶读，调用前 main 的操作数栈是 <code>[#1, 0, {input}]</code>。静态方法 add 只需要一个 int 参数，也无需传入 this。<code>invokestatic</code> 将栈顶的 {input} 传给新栈帧的局部变量槽 0，留下 <code>[#1, 0]</code> 等待结果。</p>
        <p>在 add 中，<code>iload_0</code> 读取参数，<code>getstatic</code> 读取 bias，<code>iadd</code> 将两者相加。<code>ireturn</code> 把结果 {result} 交回 main，操作数栈变为 <code>[#1, 0, {result}]</code>。下一条 <code>iastore</code> 才会把结果写入数组。</p>
      </> : <>
        <p>Read main’s operand stack from bottom to top just before the call. It holds <code>[#1, 0, {input}]</code>. The static method add takes one int and needs no receiver. <code>invokestatic</code> passes {input} to local slot 0 in a new frame, leaving <code>[#1, 0]</code> in main.</p>
        <p>Inside add, <code>iload_0</code> reads the argument, <code>getstatic</code> reads bias and <code>iadd</code> adds them. <code>ireturn</code> sends {result} back to main, whose stack now holds <code>[#1, 0, {result}]</code>. The next instruction, <code>iastore</code>, writes the array element.</p>
      </>,
      links: <>
        <Reading href={spec + '6.html#jvms-6.5.invokestatic'}>invokestatic</Reading>
        <Reading href={spec + '6.html#jvms-6.5.ireturn'}>ireturn</Reading>
        <Reading href={spec + '6.html#jvms-6.5.iastore'}>iastore</Reading>
      </>,
    },
    return: {
      title: zh ? '怎样用 JDK 复现这次执行？' : 'How can I reproduce this run with the JDK?',
      content: <>
        <p>{zh
          ? '在播放器中选择 Demo.java，复制源码并保存为同名文件。安装 JDK 后，在该文件所在目录依次运行以下命令。'
          : 'Select Demo.java in the player, copy the source and save it under that name. With a JDK installed, run these commands in the same directory.'}</p>
        <pre><code>{'javac -g Demo.java\njavap -c -v Demo\njava Demo'}</code></pre>
        {zh ? <>
          <p><code>-g</code> 保留局部变量名等调试信息。<code>javap -c -v</code> 显示字节码和常量池。在 main 的 Code 区找 <code>invokestatic</code>，按本例的编译方式，它位于字节偏移 {input < -1 ? 8 : 7}，占 3 字节，后面的 <code>iastore</code> 位于 {input < -1 ? 11 : 10}。</p>
          <p>把参数从 5 改为 -3 再编译，比较这两个偏移。<code>iconst_5</code> 只占 1 字节，<code>bipush -3</code> 需要 2 字节。最后运行当前源码会打印 <code>{result}</code>，切换静态引用只影响数组的可达性。</p>
        </> : <>
          <p><code>-g</code> preserves debug information such as local variable names. <code>javap -c -v</code> shows bytecode and the constant pool. In main’s Code section, this example places <code>invokestatic</code> at byte offset {input < -1 ? 8 : 7}. It takes 3 bytes, so <code>iastore</code> follows at {input < -1 ? 11 : 10}.</p>
          <p>Compare offsets after recompiling with 5 and −3. <code>iconst_5</code> takes one byte and <code>bipush -3</code> takes two. With the current argument, both settings of the static reference switch print <code>{result}</code>. The switch controls whether the array stays reachable.</p>
        </>}
      </>,
      links: <>
        <Reading href={manual + 'javac.html'}>javac</Reading>
        <Reading href={manual + 'javap.html'}>javap</Reading>
        <Reading href={manual + 'java.html'}>java</Reading>
      </>,
    },
    gc: {
      title: zh ? '相互引用的对象能回收吗？G1 如何处理？' : 'Can a collector reclaim a cycle? How does G1 work?',
      content: zh ? <>
        <p>沿着强引用从 GC 根出发。图中能从 A 走到 B，因此两者都存活。C 和 D 彼此引用，却没有从根通向它们的路径，所以两者都可以回收。这个例子演示了标记清除算法，实际运行时 main 返回后进程也可能直接退出。</p>
        <p>HotSpot 的 G1 将堆划成等大小的区域。并发标记帮助它估算老年代各区域的存活量。在混合回收时，G1 会把一部分老年代区域和年轻代区域一同纳入本次回收集合。</p>
        <p>当应用线程暂停时，G1 会把选中区域的存活对象复制到其他区域，更新引用，再复用腾出的空间。记忆集记录集合外可能指向集合内的位置，帮助它找到需要更新的引用，减少全堆扫描。</p>
      </> : <>
        <p>Follow strong references from the GC roots. A leads to B, so both survive. C and D point to each other, but no path from a root reaches them. Both are collectible. This is a mark-and-sweep exercise. A real process can exit as soon as main returns.</p>
        <p>HotSpot’s G1 splits the heap into equal-sized regions. Concurrent marking helps estimate live data in old regions. A mixed collection includes selected old regions along with young ones.</p>
        <p>During an evacuation pause, G1 copies survivors out of selected regions, updates references and reuses the freed space. Remembered sets track places outside the collection set that may point into it, helping G1 find pointers to update without scanning the entire heap.</p>
      </>,
      links: <Reading href={jdk + 'gctuning/garbage-first-g1-garbage-collector1.html'}>{zh ? 'G1 垃圾回收指南' : 'G1 garbage collection guide'}</Reading>,
    },
    jit: {
      title: zh ? '反复调用 add，机器码会发生什么变化？' : 'How might repeated calls change the machine code?',
      content: zh ? <>
        <p>这个示例只调用一次 add。把它放到长期运行的服务中，HotSpot 才有更多机会观察调用频率和执行路径。分层编译的一种可能是先用 C1 快速生成机器码，继续采集运行信息，再由 C2 优化热点代码。</p>
        <p>内联可以把 add 的计算直接放进调用者，省去调用开销。由于 <code>bias</code> 可以被改写，编译器仍需保留读取当前值的语义。</p>
        <p>再看数组。<code>saved = box</code> 会把引用发布到静态字段。若改成 <code>saved = null</code>，且编译器能证明数组没有逃逸、元素能用独立的值表示，就可能通过标量替换消除这次分配。能否优化取决于实际的编译结果。</p>
      </> : <>
        <p>Demo calls add only once. A long-running service gives HotSpot more chances to observe call frequency and execution paths. One possible tiered path uses C1 to generate code quickly and gather more profiles, then C2 to optimize hot code.</p>
        <p>Inlining can put the calculation directly in the caller, saving call overhead. Since <code>bias</code> is mutable, the optimized code must preserve the effect of reading its current value.</p>
        <p>Now consider the array. <code>saved = box</code> publishes a reference through a static field. With <code>saved = null</code>, the compiler may prove the array stays local and represent its element as an independent value. This scalar replacement can eliminate the allocation when the optimization succeeds.</p>
      </>,
      links: <Reading href={jdk + 'vm/java-hotspot-virtual-machine-performance-enhancements.html'}>{zh ? 'HotSpot 性能优化' : 'HotSpot performance enhancements'}</Reading>,
    },
  }
  return <div className="jvm-guide">
    <div className="jvm-guide-reading">
      <div>
        <h2>{zh ? '深入理解 JVM' : 'Inside the JVM'}</h2>
        <p>Java SE 21 · HotSpot</p>
      </div>
      <div>
        {phases.map(([phase, en, cn], i) => {
          const { title, content, links } = chapters[phase]
          return <details key={phase}>
            <summary><span aria-hidden="true">0{i + 1}</span>{title}<Plus size={20} aria-hidden="true"/></summary>
            <div className="jvm-guide-body">
              {content}
              <div className="jvm-guide-links">
                <button type="button" className="jvm-guide-jump" onClick={() => jump(phase)}>
                  <ArrowUp size={16} aria-hidden="true"/>{zh ? '回看' + cn : 'Review ' + en}
                </button>
                {links}
              </div>
            </div>
          </details>
        })}
      </div>
    </div>
    <ReachabilityCheck key={input + '/' + retain} {...{ zh, input, retain, jump }}/>
  </div>
}
