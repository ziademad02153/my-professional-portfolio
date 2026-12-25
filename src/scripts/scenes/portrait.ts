// Ziad's portrait as ink dots. It holds still and faces the visitor; the pointer only stirs the dots it passes.
// On scroll it shrinks into a small taped sticker of the face.
const vert = `
attribute vec2 aPos;
uniform vec2 uSize, uAt, uMouse, uFlow; uniform float uScale, uForm, uDot, uBody, uTouch, uReach;
varying float vInk, vTone;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 raw = aPos/1000.; float body = mod(aPos.x, 2.), a = hash(raw), b = hash(raw.yx + 3.1), c = hash(raw + 7.7);
  // Towards the bottom the ink thins from black through light grey into the white page.
  vTone = smoothstep(1150., 800., aPos.y/50. + (a - .5)*36.);
  vec2 p = aPos/50. - vec2(501., 108.);
  // Dots arrive from a loose spiral.
  float f = clamp(uForm*1.7 - a*.7, 0., 1.); f = 1. - pow(1. - f, 3.); float w = (1. - f)*(1.6 + 2.6*b), r = 1. + (1. - f)*(.35 + 1.1*c); vec2 mid = vec2(-30., 420.);
  p = mid + mat2(cos(w), sin(w), -sin(w), cos(w))*(p - mid)*r;
  vec2 q = uAt + p*uScale;
  // Near the pointer they part, swirl a little and trail along with it, then settle back.
  vec2 m = q - uMouse; float d = length(m), near = exp(-d*d/(uReach*uReach))*uTouch; vec2 out_ = m/max(d, .5);
  q += (out_*(.35 + .75*b) + vec2(-out_.y, out_.x)*(c - .5)*.9)*near*uReach*.62 + uFlow*near*(.3 + .7*a);
  vInk = mix(.35*a*smoothstep(.55, .3, length(q/uSize - .5)), 1., pow(f, 6.))*smoothstep(0., .25, uForm)*mix(1., uBody, body);
  gl_Position = vec4(q/uSize*vec2(2., -2.) + vec2(-1., 1.), 0., 1.); if (vInk < .03) gl_Position = vec4(3.);
  gl_PointSize = uDot*(.85 + .4*b);
}`;
const frag = `precision mediump float; varying float vInk, vTone; void main(){ float a = smoothstep(.5, .3, length(gl_PointCoord - .5))*vInk*.92*smoothstep(0., .55, vTone); gl_FragColor = vec4(vec3(mix(.74, .075, vTone))*a, a); }`;
const names = ['uSize', 'uAt', 'uMouse', 'uFlow', 'uScale', 'uForm', 'uDot', 'uBody', 'uTouch', 'uReach'];

export class Portrait {
  private u: Record<string, WebGLUniformLocation | null> = {};
  private form = 0;
  private last = '';
  private high = 0;
  private wide = 0;
  private ratio = 1;
  private at = { x: 0, y: 0 };
  private flow = { x: 0, y: 0 };
  private touch = 0;
  mouse = { x: -999, y: -999, on: false };
  private constructor(
    private el: HTMLCanvasElement,
    private gl: WebGLRenderingContext,
    private count: number,
  ) {}

  static async make(el: HTMLCanvasElement, src: string) {
    const data = await (await fetch(src)).arrayBuffer(),
      gl = el.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) throw new Error('no webgl');
    const prog = gl.createProgram()!;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('portrait shader');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.UNSIGNED_SHORT, false, 4, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const b = new Portrait(el, gl, Math.floor(data.byteLength / 4));
    for (const n of names) b.u[n] = gl.getUniformLocation(prog, n);
    b.resize();
    return b;
  }
  // Drawn larger than shown, so the dots stay round.
  resize() {
    this.high = this.el.clientHeight;
    this.wide = this.el.clientWidth;
    this.ratio = Math.min(Math.max(devicePixelRatio * 1.5, 1.8), 2.4);
    this.el.width = Math.round(this.wide * this.ratio);
    this.el.height = Math.round(this.high * this.ratio);
    this.gl.viewport(0, 0, this.el.width, this.el.height);
    this.last = '';
  }
  scatter() {
    this.form = 0.3;
  }

  /** k runs from 0 (the full portrait on the opening screen) to 1 (the small sticker). */
  render(k: number, w: number, dt: number, still: boolean) {
    if (!this.high) return;
    const tiny = w < 700 ? 0.7 : 0.86,
      e = k * k * (3 - 2 * k),
      mix = (a: number, b: number) => a + (b - a) * e,
      full = this.high / 1050;
    // Photo pixel (461, 312), between the eyes, travels to the middle of the sticker.
    const scale = mix(full, 0.182 * tiny),
      x = mix(this.wide / 2, 42 * tiny + 40 * scale),
      y = mix(0, 49 * tiny - 212 * scale);
    const box = this.el.getBoundingClientRect(),
      mx = this.mouse.x - box.left,
      my = this.mouse.y - box.top,
      on = this.mouse.on && !still && k < 0.15 && mx > -60 && mx < this.wide + 60 && my > -60 && my < this.high + 60;
    if (on && this.touch < 0.02) this.at = { x: mx, y: my };
    const ease = 1 - Math.exp(-dt * 11),
      px = this.at.x,
      py = this.at.y;
    if (on) {
      this.at.x += (mx - px) * ease;
      this.at.y += (my - py) * ease;
    }
    const cap = (v: number) => Math.max(-34, Math.min(34, v)),
      slow = 1 - Math.exp(-dt * 7);
    this.flow.x += (cap((this.at.x - px) * 3) - this.flow.x) * slow;
    this.flow.y += (cap((this.at.y - py) * 3) - this.flow.y) * slow;
    this.touch += ((on ? 1 : 0) - this.touch) * (1 - Math.exp(-dt * (on ? 9 : 3.2)));
    this.form = still ? 1 : Math.min(1, this.form + dt / 1.8);
    const key = [
      k.toFixed(3),
      this.form.toFixed(3),
      this.touch.toFixed(3),
      this.touch > 0.004
        ? `${this.at.x.toFixed(1)},${this.at.y.toFixed(1)},${this.flow.x.toFixed(1)},${this.flow.y.toFixed(1)}`
        : '',
    ].join();
    if (key === this.last) return;
    this.last = key;
    const { gl, u } = this;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uSize, this.wide, this.high);
    gl.uniform2f(u.uAt, x, y);
    gl.uniform2f(u.uMouse, this.at.x, this.at.y);
    gl.uniform2f(u.uFlow, this.flow.x, this.flow.y);
    gl.uniform1f(u.uScale, scale);
    gl.uniform1f(u.uForm, this.form);
    gl.uniform1f(u.uTouch, this.touch);
    gl.uniform1f(u.uReach, Math.min(58, this.high * 0.12));
    gl.uniform1f(u.uBody, 1 - Math.min(1, k * 1.5));
    gl.uniform1f(u.uDot, Math.max(mix(Math.max(0.8, Math.min(1.15, full * 2.15)), 0.74) * this.ratio, 1.2));
    gl.drawArrays(gl.POINTS, 0, Math.round(this.count * Math.min(1, Math.max(0.34, (scale / 0.46) ** 1.4))));
  }
}
