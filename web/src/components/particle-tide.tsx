import { useEffect, useRef } from "react"

function paintTide(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  ctx.clearRect(0, 0, w, h)
  const columns = Math.max(36, Math.round(w / 9))
  // Perspective compresses the far rows. A travelling crest briefly catches warm light.
  for (let row = 0; row < 17; row++) {
    const depth = row / 16
    const phase = depth * 1.8 - time * .30
    for (let column = 0; column < columns; column++) {
      const u = column / (columns - 1)
      const taper = Math.sin(Math.PI * u)
      const swell = Math.sin(u * 8.8 + phase)
      const ripple = Math.cos(u * 15.2 - depth * 2.6 + time * .19)
      const x = w * (.025 + .95 * u) + (depth - .5) * w * .064 * taper
      const y = h * (.45 + depth ** 1.4 * .37 + (.17 * swell + .054 * ripple) * taper)
      const gleam = .5 + .5 * Math.cos(u * 9 - time * .43 - depth)
      ctx.fillStyle = gleam > .88 ? "#a57c4d" : "#2d7177"
      ctx.globalAlpha = taper ** .6 * (.21 + depth * .41 + gleam * .18)
      ctx.beginPath()
      ctx.arc(x, y, .70 + depth * .64 + gleam ** 8 * .42, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

export function ParticleTide() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    let frame = 0
    let last = 0
    let time = 0
    let w = 0
    let h = 0
    function tick(now: number) {
      if (!last || now - last >= 40) {
        time += last ? Math.min(now - last, 100) / 1000 : 0
        last = now
        paintTide(ctx!, w, h, time)
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      if (!visible || !w || !h || document.hidden) return
      if (motion.matches) paintTide(ctx!, w, h, time)
      else frame = requestAnimationFrame(tick)
    }
    const size = new ResizeObserver(() => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      if (w && h) {
        const ratio = Math.min(devicePixelRatio, 2)
        canvas.width = Math.round(w * ratio)
        canvas.height = Math.round(h * ratio)
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      }
      sync()
    })
    const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    size.observe(canvas)
    viewport.observe(canvas)
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      viewport.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])
  return <canvas ref={ref} className="particle-tide" aria-hidden="true" />
}
