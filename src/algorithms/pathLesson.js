const quantity = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`

export const shortestPath = {
  id: 'shortest-path',
  title: { en: 'Shortest path', zh: '最短路径' },
  time: 'O(rows × cols)',
  space: 'O(rows × cols)',
  examples: [
    { rows: 6, cols: 10, start: 21, end: 28, walls: [4, 11, 14, 17, 18, 24, 32, 34, 36, 40, 46, 47, 48, 54] },
    { rows: 6, cols: 10, start: 50, end: 9, walls: [3, 11, 13, 16, 17, 18, 21, 25, 31, 32, 33, 35, 37, 43, 47, 49, 51, 55] },
    { rows: 6, cols: 10, start: 11, end: 48, walls: [4, 12, 14, 16, 17, 22, 24, 30, 34, 35, 37, 42, 45, 55] },
  ],
  describe({ rows, cols }, locale) {
    return locale === 'zh'
      ? `在 ${rows} × ${cols} 的迷宫中从 S 走到 G，每步只能上下左右移动一格，避开障碍并找出最短路径。`
      : `Find the shortest path from S to G in this ${rows} × ${cols} maze, moving one cell up, down, left or right without crossing walls.`
  },
  code: `function bfs({ rows, cols, start, end, walls }) {
  const blocked = new Set(walls)
  const prev = new Map([[start, null]])
  let layer = [start]
  while (layer.length && !prev.has(end)) {
    const next = []
    for (const i of layer) {
      const r = Math.floor(i / cols), c = i % cols
      for (const [y,x] of [[r,c+1],[r+1,c],[r,c-1],[r-1,c]]) {
        if (y < 0 || y >= rows || x < 0 || x >= cols) continue
        const j = y * cols + x
        if (blocked.has(j) || prev.has(j)) continue
        prev.set(j, i)
        next.push(j)
      }
    }
    layer = next
  }
  if (!prev.has(end)) return []
  const path = []
  for (let i = end; i !== null; i = prev.get(i)) path.push(i)
  return path.reverse()
}`,
  trace({ rows, cols, start, end, walls }, locale) {
    const zh = locale === 'zh'
    const steps = []
    const blocked = new Set(walls)
    const prev = new Map([[start, null]])
    let layer = [start]
    let distance = 0
    function add(lines, title, text, path = []) {
      steps.push({ lines, title, text, distance, visited: [...prev.keys()], frontier: [...layer], path })
    }

    add([2, 3, 4], zh ? '从起点出发' : 'Start at S', zh
      ? '起点 S 的距离为 0。广度优先搜索每次向外扩展一层，每层多走 1 步。'
      : 'S is 0 steps away. Breadth-first search expands one layer at a time, adding 1 step per layer.')

    while (layer.length && !prev.has(end)) {
      const next = []
      let hits = 0
      for (const i of layer) {
        const r = Math.floor(i / cols), c = i % cols
        for (const [y, x] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) {
          if (y < 0 || y >= rows || x < 0 || x >= cols) continue
          const j = y * cols + x
          if (blocked.has(j)) {
            hits++
            continue
          }
          if (prev.has(j)) continue
          prev.set(j, i)
          next.push(j)
        }
      }
      layer = next
      if (!layer.length) break
      distance++
      if (prev.has(end)) {
        add([5, 17], zh ? '首次到达终点' : 'First visit to G', zh
          ? `G 首次出现在第 ${distance} 层。之前各层都没有 G，因此不可能用更少的步数到达。`
          : `G first appears in layer ${distance}. All closer layers have been checked, so no shorter path exists.`)
      } else {
        const title = zh ? `第 ${distance} 层` : `Layer ${distance}`
        const count = layer.length
        if (hits) {
          add([10, 12, 14], title, zh
            ? `有 ${hits} 次移动被墙挡住。新发现的 ${count} 个格子都距离 S 恰好 ${distance} 步。`
            : `Walls blocked ${quantity(hits, 'move')}. We found ${quantity(count, 'new cell')} exactly ${quantity(distance, 'step')} from S.`)
        } else {
          add([12, 13, 14], title, zh
            ? `新发现 ${count} 个格子。只记录第一次到达时的前一个格子，之后就能沿原路回溯。`
            : `We found ${quantity(count, 'new cell')}. Saving the first predecessor of each cell lets us retrace the path.`)
        }
      }
    }

    if (!prev.has(end)) {
      add([5, 19], zh ? '终点不可达' : 'No path to G', zh
        ? `已检查全部 ${prev.size} 个可达格子，没有新格子可扩展，G 也不在其中。返回空数组。`
        : `We checked ${quantity(prev.size, 'reachable cell')} and ran out of moves. G is unreachable, so return an empty array.`)
    } else {
      const path = []
      for (let i = end; i !== null; i = prev.get(i)) path.push(i)
      layer = []
      add([20, 21, 22], zh ? '找到最短路径' : 'Shortest path found', zh
        ? `从 G 沿记录回到 S，再将路径反转。最短路径经过 ${path.length} 个格子，共 ${distance} 步。`
        : `Trace back from G to S and reverse the path. The shortest route takes ${quantity(distance, 'step')}.`, path.reverse())
    }
    return steps
  },
}
