// The glyph ribbon is one point-sprite draw; no CPU-side geometry changes per frame.
const vertex = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uDpr;
uniform int uSteps;
uniform int uLevels;
out float vGlyph;
out float vTone;
out float vAlpha;
float hash(float n) { return fract(sin(n * 127.1 + 17.73) * 43758.5453); }
void main() {
  float i = float(gl_VertexID / uLevels);
  float j = float(gl_VertexID % uLevels);
  float u = 6.2831853 * i / float(uSteps);
  float v = (j / float(uLevels - 1) - .5) * 2.;
  float twist = .7 * u + uTime * .18;
  float radius = 188. + v * 78. * cos(twist) + 15. * cos(3. * u - uTime * .38);
  float z = sin(u) * .64 + v * .24 * sin(twist);
  float angle = -.35 + .065 * sin(uTime * .36);
  float scale = min(uSize.x / 650., uSize.y / 465.);
  vec2 point = vec2(cos(u) * radius, sin(u) * radius * .71 + v * 25. * sin(twist));
  point = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * point;
  point = point * scale * (1. + .15 * z) + uSize * vec2(.52,.5);
  gl_Position = vec4((point / uSize) * vec2(2.,-2.) + vec2(-1.,1.),0.,1.);
  gl_PointSize = max(10.,17. * scale) * uDpr;
  float hot = pow(max(0.,cos(1.7 * v + u - uTime * .57 - 1.2)),5.);
  float edge = pow(1. - abs(v),.45);
  float light = clamp((.21 + z * .22 + hot * .53) * (.45 + .55 * edge) *
    (.55 + .45 * hash(i * float(uLevels) + j)), 0., 1.);
  float tick = floor(uTime * (2.2 + hash(i + j) * 2.7));
  float chance = hash(i * 43. + j * 7. + (hot > .27 ? tick * 131. : floor(tick / 7.)));
  vGlyph = floor(chance * 15.);
  vTone = clamp(hot * .82 + max(0., z) * .34, 0., 1.);
  vAlpha = .16 + light * .88;
}`;

const fragment = `#version 300 es
precision mediump float;
uniform sampler2D uGlyphs;
uniform bool uLight;
in float vGlyph;
in float vTone;
in float vAlpha;
out vec4 color;
void main() {
  vec2 point = vec2((vGlyph + gl_PointCoord.x) / 15., gl_PointCoord.y);
  float glyph = texture(uGlyphs,point).a;
  vec3 cool = uLight ? vec3(.46,.38,.49) : vec3(.48,.39,.52);
  vec3 warm = uLight ? vec3(.62,.22,.10) : vec3(1.,.74,.50);
  vec3 peak = uLight ? vec3(.55,.16,.06) : vec3(1.,.93,.78);
  vec3 tint = mix(mix(cool,warm,smoothstep(0.,.73,vTone)),peak,smoothstep(.62,1.,vTone));
  color = vec4(tint, glyph * vAlpha);
}`;

export function createSignalGpu(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true, premultipliedAlpha: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  if (!program || !texture) return null;
  const shaders: WebGLShader[] = [];
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Could not allocate signal shader');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Signal shader failed');
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Signal program did not link');
    gl.useProgram(program);

    const glyphs = '·:+/01=<>*{}#[]';
    const tile = 36;
    const atlas = document.createElement('canvas');
    atlas.width = tile * glyphs.length;
    atlas.height = tile;
    const ctx = atlas.getContext('2d');
    if (!ctx) throw new Error('Could not allocate signal glyph atlas');
    ctx.font = '25px Consolas, "SFMono-Regular", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    for (let i = 0; i < glyphs.length; i++) ctx.fillText(glyphs[i], (i + .5) * tile, tile * .525);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);

    const size = gl.getUniformLocation(program,'uSize');
    const time = gl.getUniformLocation(program,'uTime');
    const light = gl.getUniformLocation(program,'uLight');
    const steps = gl.getUniformLocation(program,'uSteps');
    const levels = gl.getUniformLocation(program,'uLevels');
    const dpr = gl.getUniformLocation(program,'uDpr');
    gl.uniform1i(gl.getUniformLocation(program,'uGlyphs'),0);
    let count = 0;
    let previousLight: boolean | undefined;
    return {
      resize(width: number,height: number,ratio: number) {
        if (!width || !height) return;
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform2f(size,width,height);
        gl.uniform1f(dpr,ratio);
        const horizontal = width < 440 ? 70 : 118;
        const rows = width < 440 ? 8 : 11;
        gl.uniform1i(steps,horizontal);
        gl.uniform1i(levels,rows);
        count = horizontal * rows;
      },
      paint(value: number, lightMode: boolean) {
        if (!count) return;
        gl.uniform1f(time,value);
        if (previousLight !== lightMode) {
          previousLight = lightMode;
          gl.uniform1i(light,lightMode ? 1 : 0);
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS,0,count);
      },
      dispose() { gl.deleteTexture(texture); gl.deleteProgram(program); },
    };
  } catch {
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}
