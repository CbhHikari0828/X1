export const jvmEntry = {
  id: 'jvm',
  title: { en: 'How the JVM works', zh: 'JVM 运行原理' },
  topic: { en: 'Runtime systems', zh: '运行时系统' },
  summary: {
    en: 'Trace Java bytecode, follow a reference into the heap and see what survives garbage collection.',
    zh: '逐条执行 Java 字节码，观察栈帧与堆，追踪垃圾回收和 JIT 编译。',
  },
  keywords: 'Java virtual machine HotSpot JDK javac JIT GC JVM stack frame heap class loader bytecode Java虚拟机 类加载 字节码 栈帧 操作数栈 堆 内存管理 垃圾回收 即时编译 可达性分析 标记清除',
}

export const binaryEntry = {
  id: 'binary-search',
  title: { en: 'Binary search', zh: '二分查找' },
  topic: { en: 'Search', zh: '查找' },
  summary: {
    en: 'Halve the search range at each step to find a number in a sorted array.',
    zh: '每次排除一半的查找范围，在有序数组中定位目标值。',
  },
  keywords: 'array sorted 查找 数组 折半',
}

export const insertionEntry = {
  id: 'insertion-sort',
  title: { en: 'Insertion sort', zh: '插入排序' },
  topic: { en: 'Sorting', zh: '排序' },
  summary: {
    en: 'Shift larger values to the right to make room for each new number.',
    zh: '将较大的数依次右移，为新元素腾出插入的位置。',
  },
  keywords: 'array sort 排序 数组',
}

export const pathEntry = {
  id: 'shortest-path',
  title: { en: 'Shortest path', zh: '最短路径' },
  topic: { en: 'Graphs', zh: '图论' },
  summary: {
    en: 'Explore a maze one layer at a time with breadth-first search.',
    zh: '用广度优先搜索找出迷宫中的最短路径。',
  },
  keywords: 'bfs breadth first search maze grid 广度优先搜索 迷宫 最短路',
}

const normalize = value => value.toLowerCase().replace(/\s+/g, '')
const defaultTopic = { en: 'Other', zh: '其他' }

export function createCatalog(entries) {
  const lessons = entries.filter(item => item.published !== false).map(item => {
    const { title, topic = defaultTopic, keywords, summary } = item
    const terms = [item.id, title.en, title.zh, topic.en, topic.zh, keywords, summary?.en, summary?.zh]
    return { ...item, topic, searchText: terms.filter(Boolean).map(normalize).join('\n') }
  })
  const topics = [...new Map(lessons.map(({ topic }) => [topic.en, topic])).values()]
  function findLessons(query, topic = '') {
    const text = normalize(query)
    return lessons.filter(item => (!topic || item.topic.en === topic) && item.searchText.includes(text))
  }
  return { lessons, topics, findLessons }
}
