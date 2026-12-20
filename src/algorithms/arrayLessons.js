export const binarySearch = {
  id: 'binary-search',
  title: { en: 'Binary search', zh: '二分查找' },
  time: 'O(log n)',
  space: 'O(1)',
  examples: [
    { values: [2, 5, 9, 13, 18, 24, 31, 37, 42], target: 24 },
    { values: [3, 6, 10, 14, 19, 23, 28, 36], target: 17 },
    { values: [1, 4, 8, 12, 15, 21, 26, 33, 45], target: 45 },
  ],
  describe({ target }, locale) {
    return locale === 'zh'
      ? `在升序数组中找到 ${target} 的下标（从 0 开始），找不到就返回 -1。`
      : `Find the zero-based index of ${target} in this sorted array, or return -1 if it is missing.`
  },
  code: `function binarySearch(a, target) {
  let left = 0, right = a.length - 1
  while (left <= right) {
    const mid = Math.floor((left + right) / 2)
    if (a[mid] === target) return mid
    if (a[mid] < target) {
      left = mid + 1
    } else {
      right = mid - 1
    }
  }
  return -1
}`,
  trace({ values, target }, locale) {
    const zh = locale === 'zh'
    const steps = []
    let left = 0
    let right = values.length - 1
    function add(lines, title, text, mid = -1, found = false) {
      steps.push({ values: [...values], left, right, mid, found, lines, title, text })
    }

    while (left <= right) {
      const mid = Math.floor((left + right) / 2)
      const value = values[mid]
      add([4, 5], zh ? '比较中点' : 'Check the midpoint', zh
        ? `区间 [${left}, ${right}] 的中点下标是 ${mid}。比较中点值 ${value} 和目标值 ${target}。`
        : `The midpoint of [${left}, ${right}] is index ${mid}. Compare its value ${value} with the target ${target}.`, mid)
      if (value === target) {
        add([5], zh ? '找到目标' : 'Target found', zh
          ? `下标 ${mid} 处的值正好是 ${target}，返回下标 ${mid}。`
          : `The value at index ${mid} matches ${target}. Return ${mid}.`, mid, true)
        return steps
      }
      if (value < target) {
        left = mid + 1
        add([6, 7], zh ? '右移左边界' : 'Move the left bound', zh
          ? `${value} < ${target}，中点及其左侧的值都太小。把左边界移到下标 ${left}。`
          : `${value} < ${target}, so every value up to index ${mid} is too small. Move L to ${left}.`)
      } else {
        right = mid - 1
        add([8, 9], zh ? '左移右边界' : 'Move the right bound', zh
          ? `${value} > ${target}，中点及其右侧的值都太大。把右边界移到下标 ${right}。`
          : `${value} > ${target}, so every value from index ${mid} onward is too large. Move R to ${right}.`)
      }
    }
    add([3, 12], zh ? '未找到目标' : 'Target not found', zh
      ? `左边界 ${left} 已超过右边界 ${right}，搜索区间为空。数组中没有 ${target}，返回 -1。`
      : `L = ${left} is past R = ${right}. No candidates remain for ${target}, so return -1.`)
    return steps
  },
}

export const insertionSort = {
  id: 'insertion-sort',
  title: { en: 'Insertion sort', zh: '插入排序' },
  time: 'O(n²)',
  space: 'O(1)',
  examples: [
    { values: [48, 22, 65, 37, 14, 56, 31, 43] },
    { values: [12, 18, 24, 41, 35, 47, 53, 62] },
    { values: [64, 50, 42, 42, 28, 24, 18, 12] },
  ],
  describe({ values }, locale) {
    return locale === 'zh'
      ? `将这 ${values.length} 个数从小到大排列，每次把一个数插入左边的有序部分。`
      : `Sort these ${values.length} numbers in ascending order by inserting each into the sorted part on the left.`
  },
  code: `function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    let j = i
    while (j > 0 && a[j] < a[j - 1]) {
      const prev = a[j - 1]
      a[j - 1] = a[j]
      a[j] = prev
      j--
    }
  }
  return a
}`,
  trace(input, locale) {
    const zh = locale === 'zh'
    const values = [...input.values]
    const order = values.map((_, i) => i)
    const steps = []
    function add(lines, title, text, sorted, active = -1, compare = -1) {
      steps.push({ values: [...values], order: [...order], sorted, active, compare, lines, title, text })
    }

    for (let i = 1; i < values.length; i++) {
      const value = values[i]
      let j = i
      while (j > 0) {
        const prev = values[j - 1]
        if (prev <= value) {
          add([4], zh ? '确定插入位置' : 'Keep this position', zh
            ? `${prev} ≤ ${value}，不用再左移。前 ${i + 1} 个数已有序。`
            : `${prev} ≤ ${value}, so ${value} stays here. The first ${i + 1} numbers are now sorted.`, i + 1, j, j - 1)
          break
        }
        add([4], zh ? '比较相邻元素' : 'Compare neighbors', zh
          ? `${value} 比左边的 ${prev} 小。交换这两个数，让 ${value} 向左移动一格。`
          : `${value} is smaller than its left neighbor ${prev}. Swap them to move ${value} one place left.`, j, j, j - 1)

        values[j - 1] = value
        values[j] = prev
        const original = order[j]
        order[j] = order[j - 1]
        order[j - 1] = original
        j--
        if (j === 0) {
          add([5, 6, 7, 8], zh ? '插入开头' : 'Insert at the front', zh
            ? `${value} 已移到最左端，前 ${i + 1} 个数已有序。`
            : `${value} has reached the front. The first ${i + 1} numbers are now sorted.`, i + 1, j)
        } else {
          add([5, 6, 7, 8], zh ? '向左移动一格' : 'Move one place left', zh
            ? `${value} 和 ${prev} 交换了位置。接下来要检查 ${value} 是否还比左边的 ${values[j - 1]} 小。`
            : `${value} and ${prev} swapped places. Next, check whether ${value} is smaller than ${values[j - 1]}.`, j, j)
        }
      }
    }
    const result = '[' + values.join(', ') + ']'
    add([11], zh ? '排序完成' : 'Array sorted', zh
      ? `所有元素均已就位，返回升序数组 ${result}。`
      : `All elements are in order. Return ${result}.`, values.length)
    return steps
  },
}
