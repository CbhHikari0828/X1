import { ChartNoAxesColumnIncreasing, Cpu, Route, ScanSearch } from 'lucide-react'
import { binaryEntry, insertionEntry, jvmEntry, pathEntry, createCatalog } from './catalog'
import { ArrayDiagram, BarsDiagram, GridDiagram } from './Diagrams'

// Standalone lessons are fetched only when selected. File names stay stable in shared links.
const pages = import.meta.glob('./pages/*.html', { query: '?raw', import: 'default' })
const standalone = Object.entries(pages).map(([path, load]) => {
  const name = path.slice('./pages/'.length, -'.html'.length)
  return { id: 'page-' + encodeURIComponent(name), title: { en: name, zh: name }, load }
})

// The id is part of the lesson's URL. A custom View can also replace the entire player.
export const { lessons, topics, findLessons } = createCatalog([
  {
    ...jvmEntry, icon: Cpu,
    load: () => import('./jvm/JvmLab').then(module => ({ View: module.default })),
  },
  {
    ...binaryEntry, Diagram: ArrayDiagram, icon: ScanSearch,
    load: () => import('./arrayLessons').then(module => module.binarySearch),
  },
  {
    ...insertionEntry, Diagram: BarsDiagram, icon: ChartNoAxesColumnIncreasing,
    load: () => import('./arrayLessons').then(module => module.insertionSort),
  },
  {
    ...pathEntry, Diagram: GridDiagram, icon: Route,
    load: () => import('./pathLesson').then(module => module.shortestPath),
  },
  ...standalone,
])

export const lessonHash = lesson => '#algorithms/' + lesson.id
