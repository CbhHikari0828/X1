import { useEffect } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export default function SlideControls({ stage, index, total, onChange, locale }) {
  const zh = locale === 'zh'
  useEffect(() => {
    const surface = stage.current
    let origin
    function move(delta) {
      const next = index + delta
      if (next >= 0 && next < total) onChange(next)
    }
    function keydown(event) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const previous = event.key === 'ArrowLeft' || event.key === 'PageUp'
      if (!previous && event.key !== 'ArrowRight' && event.key !== 'PageDown') return
      if (event.target.isContentEditable || event.target.closest('input, select, textarea, pre, dialog')) return
      if (document.querySelector('dialog[open], header [aria-expanded=true], .jvm-settings-toggle[aria-expanded=true]')) return
      if (event.key.startsWith('Page') && event.target.closest('.jvm-lines, .jvm-guide')) return
      const { top, bottom } = surface.getBoundingClientRect()
      if (bottom < 100 || top > window.innerHeight - 100) return
      if (previous ? index === 0 : index === total - 1) return
      event.preventDefault()
      move(previous ? -1 : 1)
    }
    function start(event) {
      origin = event.touches.length === 1 && !event.target.closest('button, select, a') ? event.touches[0] : null
    }
    function end(event) {
      if (!origin) return
      const dx = event.changedTouches[0].clientX - origin.clientX
      const dy = event.changedTouches[0].clientY - origin.clientY
      origin = null
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1)
    }
    document.addEventListener('keydown', keydown)
    surface.addEventListener('touchstart', start, { passive: true })
    surface.addEventListener('touchend', end, { passive: true })
    return () => {
      document.removeEventListener('keydown', keydown)
      surface.removeEventListener('touchstart', start)
      surface.removeEventListener('touchend', end)
    }
  }, [stage, index, total, onChange])

  return <nav className="jvm-controls slide-controls" data-slide={index + 1} aria-label={zh ? '演示翻页' : 'Slide navigation'}>
    <button type="button" aria-keyshortcuts="ArrowLeft PageUp" disabled={index === 0} onClick={() => onChange(index - 1)}>
      <ArrowLeft size={17} aria-hidden="true"/>{zh ? '上一张' : 'Previous'}
    </button>
    <span aria-live="polite" aria-atomic="true"><b key={index}>{index + 1}</b> / {total}</span>
    <button type="button" aria-keyshortcuts="ArrowRight PageDown" disabled={index === total - 1} onClick={() => onChange(index + 1)}>
      {zh ? '下一张' : 'Next'}<ArrowRight size={17} aria-hidden="true"/>
    </button>
  </nav>
}
