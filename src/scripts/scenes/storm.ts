import * as THREE from 'three';

const noise = /* glsl */ `
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 7; i++){ s += a*n2(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 3.1; a *= .52; } return s; }`;
const quad = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// Painted once into a texture, then only turned and zoomed, so it stays cheap on integrated graphics.
const paint = /* glsl */ `varying vec2 vUv; ${noise}
void main(){
  vec2 p = (vUv - .5)*5.6; float r = length(p), a = atan(p.y, p.x);
  float turn = 2.3*exp(-r*.75) + .5/(r + .32); mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)); vec2 q = m*p;
  vec2 w = vec2(fbm(q*1.2 + 4.), fbm(q*1.2 + 19.)), w2 = vec2(fbm(q*3.1 + w*3. + 7.), fbm(q*3.1 + w*3. + 31.));
  float sheet = fbm(q*vec2(1.2, 1.7) + w*2.4), torn = 1. - abs(fbm(q*vec2(3.6, 5.) + w2*2.6)*2. - 1.)*1.7;
  float wisps = fbm(vec2(a*2.2 + 6.*log(r + .2), r*16.) + w2*2.2);
  float arms = .5 + .5*sin(a*2. + 5.2*log(r + .16) + w.x*5.5);
  // Loose clumps: small bright cells that only gather where the sheet thins out.
  float clump = smoothstep(.56, .74, fbm(p*15. + w2*3.))*smoothstep(.62, .34, sheet);
  float hgt = sheet*.62 + torn*.2 + arms*.3 + wisps*.16 - .22 + .1*smoothstep(.4, 2.2, r);
  hgt = smoothstep(.2, .86, hgt); hgt = max(hgt, clump*.62);
  hgt += (fbm(p*34. + w2*6.) - .5)*.16*smoothstep(.1, .5, hgt);
  hgt *= smoothstep(.04, .42, r)*.8 + .2; hgt = mix(hgt, 0., smoothstep(.16, .06, r));
  gl_FragColor = vec4(hgt, arms, sheet, 1.);
}`;
const light = /* glsl */ `varying vec2 vUv; uniform sampler2D uH; uniform float uPx;
void main(){
  float h = texture2D(uH, vUv).r, s = 0., o = 0.; vec2 l = normalize(vec2(-.6, .8));
  for (float i = 1.; i < 9.; i++) { s += max(texture2D(uH, vUv + l*uPx*i*2.2).r - h - i*.012, 0.); }
  for (float i = 0.; i < 8.; i++) { float a = i*.785; o += texture2D(uH, vUv + vec2(cos(a), sin(a))*uPx*7.).r; }
  float slope = (texture2D(uH, vUv - l*uPx*1.3).r - texture2D(uH, vUv + l*uPx*1.3).r)*-1.;
  float broad = (texture2D(uH, vUv - l*uPx*7.).r - texture2D(uH, vUv + l*uPx*7.).r)*-1.;
  gl_FragColor = vec4(h, clamp(.5 - slope*2.6 - broad*.8, 0., 1.), clamp(1. - s*.42, 0., 1.)*clamp(1. - (o/8. - h)*1.4, 0., 1.), 1.);
}`;

const show = /* glsl */ `varying vec2 vUv;
uniform sampler2D uStorm, uText; uniform vec2 uRes, uEye, uTextBox; uniform vec3 uDrain; uniform float uDim; uniform float uTop, uTime, uZoom, uTextOn;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
void main(){
  vec2 px = vec2(vUv.x, 1. - vUv.y)*uRes;
  float R = uRes.x*1.25 + max(-uTop, 0.)*3., edge = length(px - vec2(uRes.x*.5, uTop + R)) - R;
  float haze = uRes.y*.018, a = 1. - smoothstep(-haze, haze*.7, edge);
  if (a < .003) discard;
  float near = clamp(uTop/uRes.y + .35, 0., 1.);
  vec2 s = (px - uEye)/uRes.y; s.y = -s.y*(1.25 + near*1.4); float rr = length(s);
  float t = -uTime*.016 - .3*exp(-rr*3.)*uTime*.06;
  s = mat2(cos(t), sin(t), -sin(t), cos(t))*s*uZoom;
  vec2 uv = s*.34 + .5; vec4 m = texture2D(uStorm, uv, 1.15), f = texture2D(uStorm, uv*2.6 + .13, 1.);
  float c = clamp(m.r + (f.r - .45)*.1*smoothstep(.08, .4, m.r), 0., 1.), relief = m.g + (f.g - .5)*.26;
  float far = smoothstep(.15, 1.25, rr);
  vec3 sand = mix(vec3(.60, .535, .49), vec3(.83, .69, .50), smoothstep(-.1, .75, (uEye.y - px.y)/uRes.y + near));
  vec3 col = mix(vec3(.036, .034, .032), mix(vec3(.20, .18, .172), sand*.62, far*.6), smoothstep(.03, .42, c));
  col = mix(col, sand, smoothstep(.36, .95, c)*mix(.3, 1., far));
  col *= .46 + relief*1.2; col *= mix(.5, 1., m.b); col = mix(col, col*col*1.5 + col*.25, .42); col *= 1. + .35*smoothstep(.1, .8, (px.y - uEye.y)/uRes.y);
  float lit = smoothstep(uRes.y*.5, 0., -edge)*clamp(uTop/uRes.y + .55, 0., 1.); col = mix(col, vec3(.84, .72, .54)*(.75 + relief*.4), lit*.62);
  col += (h(px + fract(uTime)*61.) - .5)*.02;
  // The copy is drawn from a texture so the eye can wind it up as it passes.
  vec2 d = px - uDrain.xy; float er = uRes.y*.115, k = dot(d, d)/(er*er), w = 6.*exp(-k*1.9)*uDrain.z;
  vec2 tp = uDrain.xy + mat2(cos(w), sin(w), -sin(w), cos(w))*d*(1. - .25*exp(-k*2.)*uDrain.z);
  col *= mix(1., .5, uDim); col *= mix(1., .4, (1. - uDim)*smoothstep(uTop + uRes.y*.24, uTop + uRes.y*.5, px.y)); // the horizon keeps its light, the words get shade
  vec2 tuv = vec2(tp.x/uRes.x, (tp.y - uTextBox.x)/uTextBox.y);
  if (uTextOn > .5 && tuv.y > 0. && tuv.y < 1.) col = mix(col, vec3(1.), texture2D(uText, vec2(tuv.x, 1. - tuv.y)).a*mix(1., smoothstep(.02, .14, k), uDrain.z));
  gl_FragColor = vec4(col, a);
}`;

const liquid = /* glsl */ `varying vec2 vUv; uniform float uTime, uAspect;
float sm(float a, float b, float k){ float x = clamp(.5 + .5*(b - a)/k, 0., 1.); return mix(b, a, x) - k*x*(1. - x); }
float seg(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 v = b - a; float t = clamp(dot(p - a, v)/dot(v, v), 0., 1.); return length(p - a - v*t) - mix(r0, r1, t); }
float field(vec2 p){ float t = uTime*.5, H = uAspect, g = .5 + .5*sin(t*.7), low = H*(.68 - .07*g);
  float d = seg(p, vec2(.12, H + .1), vec2(.27 + .02*sin(t), H*.84), .13, .035); d = sm(d, seg(p, vec2(.27 + .02*sin(t), H*.84), vec2(.46 + .03*sin(t*.8), low), .035, .05), .09);
  d = sm(d, seg(p, vec2(.86, H + .1), vec2(.73 + .02*cos(t*.9), H*.83), .1, .04), .06); d = sm(d, seg(p, vec2(.73 + .02*cos(t*.9), H*.83), vec2(.46 + .03*sin(t*.8), low), .04, .05), .1);
  d = sm(d, length((p - vec2(.47 + .03*sin(t*.8), low - .03))*vec2(1., .82)) - .075, .1);
  float f = fract(t*.16); d = sm(d, length(p - vec2(.47, low - f*H*.07)) - .035*(1. - f), .07);
  return d + .006*sin(p.y*17. + t)*sin(p.x*13. - t*.7); }
void main(){ vec2 p = vec2(vUv.x, vUv.y*uAspect); float d = field(p), e = .004; vec2 n = vec2(field(p + vec2(e, 0.)) - d, field(p + vec2(0., e)) - d)/e;
  vec3 paper = vec3(.785, .775, .782); vec3 col = paper - .16*smoothstep(.09, 0., d)*step(0., d);
  float z = clamp(-d/.055, 0., 1.), rim = 1. - z; vec3 N = normalize(vec3(n*rim, .35 + z));
  float env = .5 + .5*sin(N.x*5. + N.y*7. + 1.2); vec3 glass = mix(vec3(.02, .035, .05), vec3(.58, .62, .65), smoothstep(.25, .95, env)); glass = mix(glass, paper*.98, smoothstep(.35, 1., z)*.86); glass += pow(max(dot(N, normalize(vec3(-.5, .7, .5))), 0.), 40.);
  col = mix(col, glass, smoothstep(.003, -.003, d)); gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

export class Storm {
  scene = new THREE.Scene();
  cam = new THREE.Camera();
  u: Record<string, THREE.IUniform>;
  private canvas = document.createElement('canvas');
  private text: THREE.CanvasTexture;
  private span = { top: 0, height: 1 };
  /** Compiles off the main thread first, so preparing the planet never freezes the page. */
  static async make(r: THREE.WebGLRenderer, small: boolean) {
    const s = new THREE.Scene(),
      cam = new THREE.Camera();
    for (const fragmentShader of [paint, light, show, liquid]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader }),
      );
      m.frustumCulled = false;
      s.add(m);
    }
    await r.compileAsync(s, cam);
    return new Storm(r, small);
  }
  constructor(r: THREE.WebGLRenderer, small: boolean) {
    const size = small ? 1024 : 2048,
      rt = new THREE.WebGLRenderTarget(size, size, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        wrapS: THREE.MirroredRepeatWrapping,
        wrapT: THREE.MirroredRepeatWrapping,
      });
    const raw = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType }),
      s = new THREE.Scene(),
      m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    m.frustumCulled = false;
    s.add(m);
    const pass = (fragmentShader: string, to: THREE.WebGLRenderTarget, uniforms = {}) => {
      const mat = new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader, uniforms });
      m.material = mat as never;
      r.setRenderTarget(to);
      r.render(s, this.cam);
      mat.dispose();
    };
    pass(paint, raw);
    pass(light, rt, { uH: { value: raw.texture }, uPx: { value: 1 / size } });
    r.setRenderTarget(null);
    raw.dispose();
    rt.texture.anisotropy = 8;
    this.text = new THREE.CanvasTexture(this.canvas);
    this.text.generateMipmaps = false;
    this.text.minFilter = THREE.LinearFilter;
    const v = (value: unknown) => ({ value });
    this.u = {
      uStorm: v(rt.texture),
      uText: v(this.text),
      uRes: v(new THREE.Vector2()),
      uEye: v(new THREE.Vector2()),
      uDrain: v(new THREE.Vector3()),
      uDim: v(0),
      uTextBox: v(new THREE.Vector2(0, 1)),
      uTop: v(0),
      uTime: v(0),
      uZoom: v(1),
      uTextOn: v(0),
    };
    const q = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: quad,
        fragmentShader: show,
        uniforms: this.u,
        transparent: true,
        depthTest: false,
      }),
    );
    q.frustumCulled = false;
    this.scene.add(q);
  }
  /** Copies the laid-out words into a texture at the positions the browser gave them. */
  drawText(blocks: HTMLElement[], w: number, scroll: number) {
    if (!blocks.length) return;
    const boxes = blocks.map((b) => b.getBoundingClientRect()),
      top = Math.min(...boxes.map((b) => b.top)) - 20,
      height = Math.max(...boxes.map((b) => b.bottom)) - top + 20;
    const k = Math.min(devicePixelRatio, 2, 8000 / height, 4096 / w),
      c = this.canvas;
    c.width = Math.round(w * k);
    c.height = Math.round(height * k);
    const x = c.getContext('2d')!;
    x.scale(k, k);
    x.fillStyle = '#fff';
    x.textBaseline = 'alphabetic';
    for (const b of blocks) {
      const walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const cs = getComputedStyle(node.parentElement!);
        x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        for (const m of node.textContent!.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const q = range.getBoundingClientRect(),
            f = x.measureText(m[0]);
          x.fillText(m[0], q.left, q.top - top + (q.height + f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2);
        }
      }
    }
    this.text.dispose();
    this.text.needsUpdate = true;
    this.span = { top: top + scroll, height };
    this.u.uTextOn.value = 1;
  }
  /** The middle card is a small window onto something liquid. */
  pour(r: THREE.WebGLRenderer, box: DOMRect, h: number, time: number) {
    if (!this.liquid) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          vertexShader: quad,
          fragmentShader: liquid,
          uniforms: { uTime: { value: 0 }, uAspect: { value: 1 } },
          depthTest: false,
        }),
      );
      m.frustumCulled = false;
      this.liquid = { scene: new THREE.Scene(), mesh: m };
      this.liquid.scene.add(m);
    }
    const u = (this.liquid.mesh.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = time;
    u.uAspect.value = box.height / box.width;
    r.setViewport(box.left, h - box.bottom, box.width, box.height);
    r.render(this.liquid.scene, this.cam);
    r.setViewport(0, 0, innerWidth, h);
  }
  private liquid: { scene: THREE.Scene; mesh: THREE.Mesh } | null = null;
  update(top: number, scroll: number, w: number, h: number, time: number) {
    // The first line sits at span.top; the eye opens only when that line is about to leave the screen.
    const first = this.span.top - scroll;
    this.u.uDrain.value.set(w * 0.5, h * 0.05, 1 - THREE.MathUtils.smoothstep(first, h * -0.03, h * 0.11));
    this.u.uDim.value = THREE.MathUtils.smoothstep(-top / h, 0.05, 0.75);
    this.u.uRes.value.set(w, h);
    this.u.uTop.value = top;
    this.u.uTime.value = time;
    this.u.uEye.value.set(
      w * 0.5,
      Math.max(h * (0.46 - 0.4 * THREE.MathUtils.smoothstep(-top / h, 1.2, 3.6)), top + h * 1.05),
    );
    this.u.uZoom.value = 1.02 - 0.34 * THREE.MathUtils.smoothstep(-top / h, -0.5, 5);
    this.u.uTextBox.value.set(this.span.top - scroll, this.span.height);
  }
}
