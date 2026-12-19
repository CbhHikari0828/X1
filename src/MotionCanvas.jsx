import { useLayoutEffect, useRef } from 'react'

// Keep each scene's clock local. Offscreen time and time spent in dialogs
// never advance the simulation or trigger a jump on the next frame.
export default function MotionCanvas({ create, paused, className, tool }) {
  const canvas = useRef(null)
  const pause = useRef()
  useLayoutEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    if (!ctx) return
    const scene = create(el, ctx)
    let time = 0
    let frame, previous
    let visible = false
    let stopped = false

    function tick(now) {
      const dt = Math.max(0, Math.min(0.06, (now - previous) / 1000))
      previous = now
      time += dt
      scene.draw(time, dt)
      frame = requestAnimationFrame(tick)
    }
    function schedule() {
      cancelAnimationFrame(frame)
      if (stopped || !visible || document.hidden) return
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }
    pause.current = value => {
      stopped = value
      if (!time && stopped) time = 2
      schedule()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    const size = new ResizeObserver(() => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio)
      el.width = w * dpr
      el.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      scene.resize(w, h)
      scene.draw(time, 0)
    })
    observer.observe(el)
    size.observe(el)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      scene.dispose?.()
    }
  }, [create])
  useLayoutEffect(() => { pause.current?.(paused) }, [paused])
  return <canvas ref={canvas} className={className} data-tool={tool} aria-hidden="true" />
}
