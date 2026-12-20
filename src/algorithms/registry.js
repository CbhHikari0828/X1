import { ChartNoAxesColumnIncreasing, Route, ScanSearch } from 'lucide-react'
import { binarySearch, insertionSort } from './arrayLessons'
import { shortestPath } from './pathLesson'
import { ArrayDiagram, BarsDiagram, GridDiagram } from './Diagrams'

// Standalone lessons are fetched only when selected. File names stay stable in shared links.
const pages = import.meta.glob('./pages/*.html', { query: '?raw', import: 'default' })
const standalone = Object.entries(pages).map(([path, load]) => {
  const name = path.slice('./pages/'.length, -'.html'.length)
  return { id: 'page-' + encodeURIComponent(name), title: { en: name, zh: name }, load }
})

// The id is part of the lesson's URL. A custom View can also replace the entire player.
export const lessons = [
  { ...binarySearch, Diagram: ArrayDiagram, icon: ScanSearch, keywords: 'array sorted 查找 数组 折半' },
  { ...insertionSort, Diagram: BarsDiagram, icon: ChartNoAxesColumnIncreasing, keywords: 'array sort 排序 数组' },
  { ...shortestPath, Diagram: GridDiagram, icon: Route, keywords: 'bfs breadth first search maze grid 广度优先搜索 迷宫 最短路' },
  ...standalone,
]

export const lessonHash = lesson => '#algorithms/' + lesson.id

export function findLessons(query) {
  return lessons.filter(({ title, keywords }) =>
    [title.en, title.zh, keywords].join(' ').toLowerCase().replaceAll(' ', '').includes(query)
  )
}
