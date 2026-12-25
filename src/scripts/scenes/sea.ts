import * as THREE from 'three';

// The last screen: a tank of water seen from just under its surface. The surface is a small wave
// simulation, and the light shafts are computed from its curvature, so stirring it moves both.
const NX = 192,
  NZ = 18,
  FX = 56,
  FY = 28;
const MX = 640,
  MZ = 24;
const quad = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const shared = /* glsl */ `
uniform sampler2D uWave; uniform float uTime, uAspect;
const float EYE = .42, TOP = .965, AMP = 1.;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
float persp(float z){ return 1./(1. + z*.2); }
float across(float x, float z){ return .5 + (x - .5)/persp(z)*.62; }
float line(float x, float z){ float k = persp(z); return EYE + (TOP - EYE)*k + texture2D(uWave, vec2(across(x, z), (z*float(${MZ - 1}) + .5)/float(${MZ}))).r*AMP*k; }`;

// The swell, the broken water on top of it and the froth pattern are combined once per frame into one small map.
const blend = /* glsl */ `varying vec2 vUv; uniform sampler2D uSwell; uniform float uTime;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
void main(){ float x = vUv.x, z = (vUv.y*float(${MZ}) - .5)/float(${MZ - 1}); vec2 w = texture2D(uSwell, vec2(x, (z*float(${NZ - 1}) + .5)/float(${NZ}))).rg;
  w.r += (n2(vec2(x*15. + uTime*.035, z*3.5 + uTime*.05)) - .5)*.026 + (n2(vec2(x*39. - uTime*.05, z*8. + uTime*.07)) - .5)*.011 + (n2(vec2(x*112. + uTime*.08, z*18.)) - .5)*.0035;
  float X = (x - .5)/.62 + .5; float clump = n2(vec2(X*34. + uTime*.05, z*7. + 3.))*.6 + n2(vec2(X*88. - uTime*.07, z*16.))*.4;
  gl_FragColor = vec4(w, clump, 1.); }`;

const body = /* glsl */ `varying vec2 vUv; ${shared}

vec2 wave(float x, float z){ return texture2D(uWave, vec2(across(x, z), (z*float(${MZ - 1}) + .5)/float(${MZ}))).rg; }
void main(){
  float x = vUv.x, y = vUv.y, front = line(x, 0.), dep = front - y;
  vec3 col = vec3(0.);
  float side = smoothstep(1.02, .62, abs(x - .5)*2.), inside = smoothstep(-.0012, .0018, dep);
  dep = max(dep, 0.);
  // Shafts: light gathered at the surface, followed down its slant and spreading as it sinks.
  float shaft = 0., fine = 0., grain = h(vUv*811. + fract(uTime))*.5;
  for (float i = 0.; i < 6.; i++) {
    float z = (i + grain)/6., lean = (x - .5)*-.42 + .05*sin(z*5. + uTime*.07), spread = (h(vec2(i, 4.) + vUv*577.) - .5)*dep*.16;
    float g = wave(x + dep*lean + spread, z).g; shaft += g; fine += g*g*g*1.5;
  }
  shaft /= 6.; fine /= 6.;
  float dust = .8 + .4*n2(vec2(x*uAspect*5. + uTime*.02, y*7. - uTime*.03));
  col = mix(vec3(.0075, .017, .0235), vec3(.0012, .0045, .0065), smoothstep(0., .7, dep));
  col += (shaft*.58 + fine*2.5)*mix(vec3(.125, .15, .22), vec3(.032, .066, .084), smoothstep(0., .55, dep))*exp(-dep*1.75)*dust;
  col += vec3(.018, .027, .04)*exp(-dep*14.);
  // The underside of the surface, found by stepping back through the waves.
  float back = line(x, 1.);
  if (y > back - .01) {
    float pz = 0., py = front, hit = -1.;
    for (float i = 1.; i < 11.; i++) { float z = i/10.; z *= z; float ly = line(x, z); if (y <= py && y > ly) { hit = mix(pz, z, clamp((py - y)/max(py - ly, 1e-4), 0., 1.)); break; } pz = z; py = min(py, ly); }
    if (hit >= 0.) {
      float e = .006; vec2 w = wave(x, hit); float X = (x - .5)/persp(hit)*uAspect;
      float sx = (wave(x + e, hit).r - wave(x - e, hit).r)/e, sz = (wave(x, min(hit + .06, 1.)).r - w.r)/.06;
      float r1 = n2(vec2(X*17. + uTime*.35, hit*7. - uTime*.5)), r2 = n2(vec2(X*46. - uTime*.6, hit*15. + uTime*.4)); sx += (r1 - .5)*.75 + (r2 - .5)*.5; sz += (r2 - .5)*.7;
      float glint = pow(clamp(.40 + sx*.45 - sz*.32, 0., 1.), 6.), sheen = smoothstep(.45, 1.5, .5 + sx*.4)*(.35 + r1*.9);
      vec3 under = vec3(.005, .012, .019) + sheen*vec3(.014, .024, .036)*(.4 + w.g*3.) + glint*(.06 + w.g*1.5)*vec3(.42, .54, .68);
      col = mix(col, under + col*.55, .82*smoothstep(1.02, .75, hit)*smoothstep(0., .012, dep + .004));
    }
  }
  // Light pooling where the froth gathers.
  float lit0 = wave(x, 0.).g; if (dep < .16) { float pool = n2(vec2(x*30. + dep*22. + uTime*.05, dep*38. + 3.))*.6 + n2(vec2(x*82. - dep*30. - uTime*.07, dep*90.))*.4; col += smoothstep(.42, .8, pool)*exp(-dep*30.)*(lit0 + .04)*vec3(.4, .48, .6)*1.6; }
  float rim = exp(-dep*330.)*(.05 + .5*lit0); col += rim*vec3(.28, .36, .46);
  // Far edge of the tank glimpsed through the troughs.
  float air = front - y; if (air < 0.) { float b = line(x, .55) + .045; col = vec3(.02, .03, .042)*exp(-abs(y - b)*220.)*.8 + vec3(.004, .007, .010)*exp(air*24.); inside = 1.; }
  col *= mix(.12, 1., side)*inside;
  col += (h(vUv*937. + fract(uTime*7.)) - .5)*.0035;
  gl_FragColor = vec4(pow(max(col, 0.), vec3(.76)), 1.);
}`;

// Froth rides the simulated surface on the GPU; specks and droplets are moved on the CPU.
const frothVert = /* glsl */ `${shared} attribute vec4 aSeed; uniform float uSize; varying float vA;

void main(){ float z = aSeed.y*aSeed.y*.8, x = fract(aSeed.x + uTime*.0016*(aSeed.w - .3)); float u = across(x, z); vec3 w = texture2D(uWave, vec2(u, (z*float(${MZ - 1}) + .5)/float(${MZ}))).rgb;
  float clump = w.b, sink = pow(aSeed.z, 2.6)*(.012 + .07*clump*clump)*(.5 + w.g*1.6), y = line(x, z) - sink + .0035*sin(uTime*(1. + aSeed.w*2.) + aSeed.x*90.);
  float gather = smoothstep(.05, .42, w.g + (aSeed.w - .5)*.1)*smoothstep(.45, .62, clump) + .26*step(.86, aSeed.w)*smoothstep(.02, .2, w.g); vA = gather*(.3 + 1.2*pow(aSeed.w, 2.))*(.7 + .3*sin(uTime*(.8 + 2.*aSeed.z) + aSeed.x*400.))*smoothstep(1.02, .7, abs(x - .5)*2.);
  gl_Position = vec4(x*2. - 1., y*2. - 1., 0., 1.); gl_PointSize = max(uSize*(.44 + 1.15*pow(aSeed.w, 12.)), 1.3)*mix(1.15, .65, z); }`;
const speckVert = `attribute vec3 position2; attribute float aGlow; uniform float uSize; varying float vA; void main(){ vA = aGlow; gl_Position = vec4(position2.xy*2. - 1., 0., 1.); gl_PointSize = uSize*position2.z; }`;
const dotFrag = `varying float vA; uniform vec3 uTint; void main(){ float d = length(gl_PointCoord - .5)*2.; float a = smoothstep(1., .15, d)*vA; if (a < .004) discard; gl_FragColor = vec4(uTint*a, 1.); }`;

export class Sea {
  readonly target = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  private h = new Float32Array(NX * NZ);
  private v = new Float32Array(NX * NZ);
  private g = new Float32Array(NX * NZ);
  private raw = new Uint16Array(NX * NZ * 2);
  private tex = new THREE.DataTexture(this.raw, NX, NZ, THREE.RGFormat, THREE.HalfFloatType);
  private scene = new THREE.Scene();
  private cam = new THREE.Camera();
  private map = new THREE.WebGLRenderTarget(MX, MZ, { type: THREE.HalfFloatType, depthBuffer: false });
  private mix = new THREE.Scene();
  private u = {
    uSwell: { value: this.tex },
    uWave: { value: this.map.texture },
    uTime: { value: 0 },
    uAspect: { value: 2 },
    uSize: { value: 3 },
  };
  private n: number;
  private spots: Float32Array;
  private pace: Float32Array;
  private look: Float32Array;
  private glow: Float32Array;
  private pos: THREE.BufferAttribute;
  private lum: THREE.BufferAttribute;
  private drops: number;
  private next = 0;
  private flow = new Float32Array(FX * FY * 2);
  private mouse = { x: 0.5, y: 0.5, dx: 0, dy: 0, on: false };
  private acc = 0;
  private clock = 0;
  private odd = 0;
  private aspect = 2;

  constructor(small: boolean) {
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    const pre = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader: blend, uniforms: this.u, depthTest: false }),
    );
    pre.frustumCulled = false;
    this.mix.add(pre);
    const add = (geometry: THREE.BufferGeometry, vertexShader: string, tint: string) => {
      const m = new THREE.Points(
        geometry,
        new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader: dotFrag,
          uniforms: { ...this.u, uTint: { value: new THREE.Color(tint) } },
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          depthTest: false,
          transparent: true,
        }),
      );
      m.frustumCulled = false;
      this.scene.add(m);
    };
    const q = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader: body, uniforms: this.u, depthTest: false }),
    );
    q.frustumCulled = false;
    q.renderOrder = -1;
    this.scene.add(q);
    const froth = small ? 5000 : 14000,
      seed = new Float32Array(froth * 4).map(() => Math.random()),
      fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(froth * 3), 3));
    fg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    add(fg, frothVert, '#b9cde0');
    this.drops = small ? 120 : 320;
    this.n = (small ? 560 : 2100) + this.drops;
    this.spots = new Float32Array(this.n * 3);
    this.pace = new Float32Array(this.n * 2);
    this.look = new Float32Array(this.n * 3);
    this.glow = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const drop = i < this.drops;
      this.spots.set(
        [
          Math.random(),
          drop ? -9 : Math.random(),
          drop ? 0.7 + Math.random() * 0.9 : 0.62 + Math.pow(Math.random(), 6) * 1.1,
        ],
        i * 3,
      );
      this.look.set([Math.random() * 6.28, 0.3 + Math.random(), Math.pow(Math.random(), 2.2)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
    this.pos = new THREE.BufferAttribute(this.spots, 3);
    this.lum = new THREE.BufferAttribute(this.glow, 1);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.lum.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position2', this.pos);
    g.setAttribute('aGlow', this.lum);
    add(g, speckVert, '#a9b3b3');
    for (let i = 0; i < 260; i++) this.step(1 / 60); // start already rolling
  }
  resize(w: number, h: number) {
    this.aspect = w / h;
    this.u.uAspect.value = w / h;
    this.u.uSize.value = Math.max(h / 330, 1.6);
    this.target.setSize(Math.max(Math.round(w), 2), Math.max(Math.round(h), 2));
  }
  async compile(r: THREE.WebGLRenderer) {
    await r.compileAsync(this.mix, this.cam);
    await r.compileAsync(this.scene, this.cam);
  }

  /** Pointer in 0..1, y up. */
  stir(x: number, y: number) {
    const m = this.mouse;
    if (m.on) {
      m.dx += x - m.x;
      m.dy += y - m.y;
    }
    m.x = x;
    m.y = y;
    m.on = true;
  }
  /** A tap or click drops a stone in. */
  drop(x: number, y: number) {
    this.push(x, -0.62 * Math.exp(-Math.pow((0.96 - y) / 0.5, 2)), 6);
    this.spray(x, 22, 0.9);
  }

  private push(x: number, power: number, reach: number) {
    const c = (0.5 + (x - 0.5) * 0.62) * (NX - 1);
    for (let j = 0; j < NZ; j++)
      for (let i = Math.max(1, Math.floor(c - reach * 3)); i < Math.min(NX - 1, c + reach * 3); i++) {
        const d = (i - c) / reach,
          z = (j - NZ * 0.3) / 7;
        this.v[j * NX + i] += power * Math.exp(-d * d - z * z);
      }
  }
  private surface(x: number) {
    const c = Math.min(Math.max(0.5 + (x - 0.5) * 0.62, 0), 0.999) * (NX - 1),
      i = Math.floor(c);
    return 0.965 + this.h[i] + (this.h[i + 1] - this.h[i]) * (c - i);
  }
  private spray(x: number, count: number, power: number) {
    for (let k = 0; k < count; k++) {
      const i = (this.next = (this.next + 1) % this.drops),
        px = x + (Math.random() - 0.5) * 0.05;
      this.spots[i * 3] = px;
      this.spots[i * 3 + 1] = this.surface(px) + 0.002;
      this.pace[i * 2] = (Math.random() - 0.5) * 0.16 * power;
      this.pace[i * 2 + 1] = (0.05 + Math.random() * 0.2) * power;
    }
  }

  private step(dt: number) {
    const { h, v } = this,
      m = this.mouse;
    this.odd ^= 1;
    dt *= 0.24;
    const t = (this.clock += dt); // heavy water: everything on the surface takes its time
    // Swell enters from both ends and from slow gusts; the wave equation does the rest.
    for (let j = 0; j < NZ; j += 1) {
      const z = j / NZ;
      for (let i = 0; i < NX; i += 1) {
        const x = i / NX;
        if ((i + j + this.odd) & 1) continue;
        v[j * NX + i] +=
          2 *
          dt *
          (0.115 * Math.sin(x * 8.5 - t * 0.55 + z * 1.4) +
            0.075 * Math.sin(x * 14.5 + t * 0.7 - z * 2.1 + 2) +
            0.05 * Math.sin(x * 33 - t * 1.1 + z * 4 + Math.sin(t * 0.3) * 2));
      }
    }
    if (m.on && (m.dx || m.dy)) {
      const sp = Math.min(Math.hypot(m.dx * this.aspect, m.dy) * 60, 7),
        near = Math.exp(-Math.pow((this.surface(m.x) - m.y) / 0.42, 2)),
        c = (0.5 + (m.x - 0.5) * 0.62) * (NX - 1);
      const sx = Math.max(-0.05, Math.min(0.05, m.dx)),
        sy = Math.max(-0.05, Math.min(0.05, m.dy));
      for (let j = 0; j < NZ; j++)
        for (let i = Math.max(1, Math.floor(c - 26)); i < Math.min(NX - 1, c + 26); i++) {
          const d = (i - c) / 9,
            z = (j - NZ * 0.3) / 8,
            bell = Math.exp(-d * d - z * z);
          v[j * NX + i] += near * bell * (sx * d * 6.2 + sy * 4.8);
        }
      if (near > 0.55 && sp > 1.1) this.spray(m.x, Math.min(Math.ceil(sp * near), 6), Math.min(0.4 + sp * 0.18, 1.3));
      // The same movement drags the water below.
      for (let fy = 0; fy < FY; fy++)
        for (let fx = 0; fx < FX; fx++) {
          const ax = (fx / (FX - 1) - m.x) * this.aspect,
            ay = fy / (FY - 1) - m.y,
            f = Math.exp(-(ax * ax + ay * ay) / 0.018),
            k = (fy * FX + fx) * 2;
          this.flow[k] += sx * f * 7;
          this.flow[k + 1] += sy * f * 7;
        }
      m.dx = m.dy = 0;
    }
    const c2 = 150 * dt,
      damp = Math.pow(0.55, dt);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i,
          a = h[k],
          lap =
            h[k - (i ? 1 : 0)] +
            h[k + (i < NX - 1 ? 1 : 0)] +
            (h[k - (j ? NX : 0)] + h[k + (j < NZ - 1 ? NX : 0)]) * 0.7 -
            3.4 * a;
        v[k] = (v[k] + (lap * c2 - a * 2.2 * dt)) * damp;
      }
    for (let k = 0; k < h.length; k++) {
      h[k] += v[k] * dt;
      if (h[k] > 0.03) v[k] -= (h[k] - 0.03) * 14 * dt * 10;
      if (h[k] < -0.05) v[k] -= (h[k] + 0.05) * 14 * dt * 10;
      h[k] = Math.max(-0.14, Math.min(0.1, h[k]));
    }
    const fade = Math.pow(0.12, dt);
    for (let k = 0; k < this.flow.length; k++) this.flow[k] *= fade;
  }
  update(r: THREE.WebGLRenderer, dt: number, time: number, part = 1) {
    this.acc = Math.min(this.acc + dt, 0.05);
    while (this.acc >= 1 / 60) {
      this.step(1 / 60);
      this.acc -= 1 / 60;
    }
    const { h, g, raw } = this,
      half = THREE.DataUtils.toHalfFloat,
      gate = (x: number, z: number) =>
        0.5 + 0.5 * Math.sin(x * 17 + time * 0.13 + z * 1.9 + 1.7 * Math.sin(x * 5.3 - time * 0.09));
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i,
          l = Math.max(i - 3, 0),
          q = Math.min(i + 3, NX - 1),
          bend = h[j * NX + l] + h[j * NX + q] - 2 * h[k],
          open = gate(i / NX, j / NZ),
          aim = Math.max(0, 0.34 - bend * 34) * (0.1 + 1.5 * open * open * open);
        g[k] += (Math.min(aim, 1.1) - g[k]) * Math.min(dt * 5, 1);
        raw[k * 2] = half(h[k]);
        raw[k * 2 + 1] = half(g[k]);
      }
    this.tex.needsUpdate = true;
    this.u.uTime.value = time;
    const { spots, pace, look, glow, flow } = this;
    for (let i = 0; i < this.n; i++) {
      const a = i * 3,
        b = i * 2;
      let x = spots[a],
        y = spots[a + 1];
      if (i < this.drops) {
        if (y > -1) {
          pace[b + 1] -= 0.62 * dt;
          x += pace[b] * dt;
          y += pace[b + 1] * dt;
          if (pace[b + 1] < 0 && y < this.surface(x)) y = -9;
        }
        glow[i] = y > -1 ? 0.75 : 0;
      } else {
        const f =
            (Math.min(Math.floor(Math.max(y, 0) * FY), FY - 1) * FX +
              Math.min(Math.floor(Math.max(x, 0) * FX), FX - 1)) *
            2,
          ph = look[a],
          s = look[a + 1];
        pace[b] += (flow[f] * 0.5 + Math.sin(time * 0.21 * s + ph + y * 5) * 0.0035 - pace[b]) * Math.min(dt * 3, 1);
        pace[b + 1] +=
          (flow[f + 1] * 0.5 + Math.cos(time * 0.17 * s + ph * 2 + x * 6) * 0.003 - 0.0015 - pace[b + 1]) *
          Math.min(dt * 3, 1);
        x += pace[b] * dt;
        y += pace[b + 1] * dt;
        if (x < 0) x += 1;
        if (x > 1) x -= 1;
        if (y < 0) y += 1;
        const top = this.surface(x) - 0.005;
        if (y > top) y = 0.02;
        const c = Math.floor(Math.min(Math.max(0.5 + (x - 0.5) * 0.62, 0), 0.999) * (NX - 1)),
          lit = g[c + NX * 5] * Math.exp(-(top - y) * 1.7);
        glow[i] =
          (0.42 + 1.5 * look[a + 2]) *
          (0.8 + lit * 1.8) *
          (0.7 + 0.3 * Math.sin(time * s * 1.4 + ph)) *
          Math.min((1 - Math.abs(x - 0.5) * 2) * 4, 1);
      }
      spots[a] = x;
      spots[a + 1] = y;
    }
    this.pos.needsUpdate = this.lum.needsUpdate = true;
    const was = r.getRenderTarget();
    r.setRenderTarget(this.map);
    r.render(this.mix, this.cam);
    this.target.viewport.set(0, 0, Math.round(this.target.width * part), Math.round(this.target.height * part));
    r.setRenderTarget(this.target);
    r.render(this.scene, this.cam);
    r.setRenderTarget(was);
  }
}
