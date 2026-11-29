import { useEffect, useReducer, useRef } from "react"
import stillUrl from "@/assets/ark-storm-poster.jpg"
import oceanUrl from "@/assets/north-atlantic.jpg"
import skyUrl from "@/assets/atlantic-squall.jpg"
import hullUrl from "@/assets/ark-hull.webp"
import sprayUrl from "@/assets/bow-spray.webp"
import { ArkMotion, waveHeights, waveNumbers } from "./ark-motion"
import fragmentSource from "./ark-sea.frag?raw"

const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2(position.x, -position.y) * .5 + .5;
  gl_Position = vec4(position, 0., 1.);
}`

export function ArkScene() {
  const ref = useRef<HTMLCanvasElement>(null)
  const motionState = useRef<ArkMotion | null>(null)
  const [contextVersion, restore] = useReducer((version: number) => version + 1, 0)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" })
    if (!gl) return
    const program = gl.createProgram()
    if (!program) return
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(kind)
      if (!shader) { gl.deleteProgram(program); return }
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, "position")
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    const plates = [
      { uniform: "oceanPlate", url: oceanUrl },
      { uniform: "hullPlate", url: hullUrl },
      { uniform: "sprayPlate", url: sprayUrl },
      { uniform: "skyPlate", url: skyUrl },
    ].map(plate => ({ ...plate, image: new Image(), texture: gl.createTexture() }))
    const crop = gl.getUniformLocation(program, "crop")
    const clock = gl.getUniformLocation(program, "time")
    let frame = 0
    let last = 0
    const hullMotion = motionState.current ??= new ArkMotion()
    const pose = gl.getUniformLocation(program, "pose")
    const spray = gl.getUniformLocation(program, "impact")
    const phases = gl.getUniformLocation(program, "phases")
    gl.uniform3fv(gl.getUniformLocation(program, "waveNumbers"), waveNumbers)
    gl.uniform3fv(gl.getUniformLocation(program, "waveHeights"), waveHeights)
    let ready = false
    let visible = false
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    function draw() {
      gl!.uniform1f(clock, hullMotion.time)
      gl!.uniform3fv(phases, hullMotion.phases)
      gl!.uniform2f(pose, hullMotion.pitch, hullMotion.heave)
      gl!.uniform2f(spray, hullMotion.sprayAge, hullMotion.sprayForce)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
      if (canvas!.style.opacity !== "1") canvas!.style.opacity = "1"
    }
    function tick(now: number) {
      if (!last || now-last >= 1000/60 - 1) {
        hullMotion.advance(last ? (now-last)/1000 : 0)
        last = now
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      if (!ready || !visible || document.hidden) return
      draw()
      if (!motion.matches) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (!ready || !canvas || !gl || !canvas.clientWidth || !canvas.clientHeight) return
      const sampling = Math.min(window.devicePixelRatio, 2, 3840 / Math.max(canvas.clientWidth, 1))
      const width = Math.max(1, Math.round(canvas.clientWidth * sampling))
      const height = Math.max(1, Math.round(canvas.clientHeight * sampling))
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      gl.viewport(0, 0, canvas.width, canvas.height)
      const image = plates[0].image
      const ratio = canvas.width / canvas.height / (image.width / image.height)
      gl.uniform2f(crop, Math.min(1,ratio), Math.min(1,1/ratio))
      sync()
    }
    let loaded = 0
    plates.forEach(({ uniform, url, image, texture }, unit) => {
      image.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        gl.uniform1i(gl.getUniformLocation(program, uniform), unit)
        loaded++
        if (loaded === plates.length) {
          ready = true
          resize()
        }
      }
      image.src = url
    })
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    view.observe(canvas)
    function contextLost(event: Event) {
      event.preventDefault()
      ready = false
      canvas!.style.opacity = "0"
      sync()
    }
    canvas.addEventListener("webglcontextlost", contextLost)
    canvas.addEventListener("webglcontextrestored", restore)
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    return () => {
      for (const { image, texture } of plates) {
        image.onload = null
        gl.deleteTexture(texture)
      }
      cancelAnimationFrame(frame)
      observer.disconnect()
      view.disconnect()
      canvas.removeEventListener("webglcontextlost", contextLost)
      canvas.removeEventListener("webglcontextrestored", restore)
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [contextVersion])
  return <div className="ark-scene" aria-hidden="true" style={{backgroundImage: `url("${stillUrl}")`}}><canvas ref={ref} /></div>
}
