import { useEffect, useRef } from 'react'

// A slowly twisting sheet of sample points, in the colors of the lab's tree icon.
export default function LabWave({ paused }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    if (!ctx) return
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    const colors = ['#ffb323', '#ff9735', '#ff7522', '#ff5832', '#ff4947']
    let frame, last = 0
    function draw(time) {
      const t = time * .00045
      ctx.clearRect(0, 0, 720, 260)
      for (let i = 0; i <= 110; i++) {
        const u = i / 110
        const envelope = Math.sin(u * Math.PI)
        const angle = u * 8.4 - .38 + .75 * Math.sin(t)
        const center = 130 + 52 * Math.sin(u * 7.6 + .5 + .55 * Math.cos(t))
        for (let j = 0; j <= 24; j++) {
          const v = j / 12 - 1
          const depth = v * Math.cos(angle)
          const x = 720 * u + 48 * depth
          const y = center + v * 56 * Math.sin(angle) + 12 * Math.cos(3 * v + 7 * u + t)
          ctx.globalAlpha = envelope * (.65 + depth * .3)
          ctx.fillStyle = colors[Math.floor((v + 1) * 2.49)]
          ctx.beginPath()
          ctx.arc(x, y, 1.45 + depth * .52, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    function tick(time) {
      if (time - last >= 1000 / 30) {
        last = time
        draw(time)
      }
      frame = requestAnimationFrame(tick)
    }
    draw(0)
    if (paused) return
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(tick)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [paused])
  return <canvas ref={canvas} className="lab-wave" width="1440" height="520" aria-hidden="true"/>
}
