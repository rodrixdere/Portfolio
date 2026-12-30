// Puntos redondos con WebGL: miles de partículas que en canvas 2D no llegarían a 60 fps

const FRAGMENT = `
precision mediump float;
varying vec4 v_color;
void main() {
  float a = v_color.a * smoothstep(0.5, 0.34, length(gl_PointCoord - 0.5));
  if (a < 0.01) discard;
  gl_FragColor = vec4(v_color.rgb * a, a);
}`

// Los teléfonos tienen píxeles más chicos: con más resolución los puntos salen nítidos
export const dprFor = (W: number) => (W < 700 ? Math.min(2.5, Math.max(1.5, devicePixelRatio)) : 1.5)

// En pantallas de 120 o 144 Hz dibuja cuadro por medio: se ve igual y gasta la mitad
export const MIN_FRAME = 12

export function createProgram(gl: WebGLRenderingContext, vertex: string, fragment = FRAGMENT) {
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL')
  }
  return program
}

// Atributos intercalados en un solo buffer, en el orden de `layout`
export function bindBuffer(gl: WebGLRenderingContext, program: WebGLProgram, buffer: WebGLBuffer | null, layout: [string, number][]) {
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  const stride = layout.reduce((sum, [, size]) => sum + size, 0) * 4
  let offset = 0
  for (const [name, size] of layout) {
    const at = gl.getAttribLocation(program, name)
    if (at >= 0) {
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset)
    }
    offset += size * 4
  }
}

export function getContext(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' })
  gl?.enable(gl.BLEND)
  gl?.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return gl
}
