import { flushSync } from 'react-dom'

// Keep snapshot names scoped to a single transition. A layout switch moves
// individual cards, while a theme change needs one continuous surface.
let current
export function changeView(effect, update, cover) {
  const root = document.documentElement
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  current?.skipTransition()
  root.dataset.transition = effect
  if (cover) cover.style.viewTransitionName = 'cover'
  const transition = document.startViewTransition(() => {
    if (cover) cover.style.removeProperty('view-transition-name')
    flushSync(update)
  })
  current = transition
  // Starting a second action before the first snapshot is ready skips its animation.
  // The update still runs and any update error propagates through finished.
  transition.ready.catch(() => {})
  transition.finished.finally(() => {
    if (current !== transition) return
    current = null
    delete root.dataset.transition
  })
}
