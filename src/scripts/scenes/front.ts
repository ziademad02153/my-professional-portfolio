import * as THREE from 'three';
import { Sea } from './sea';

// Everything that passes in front of the page: the two beams, the metal, and the deep water at the end.
const S = THREE.MathUtils.smoothstep,
  L = THREE.MathUtils.lerp;
const quad = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const deep = /* glsl */ `varying vec2 vUv; uniform sampler2D uSea; uniform float uTime, uHole, uDrop;
void main(){ float lip = 1. - uDrop*1.12 + .03*sin(vUv.x*9. + uTime*1.4) + .015*sin(vUv.x*23. - uTime*2.), a = uHole*smoothstep(lip, lip + .004, vUv.y); if (a < .003) discard; gl_FragColor = vec4(texture2D(uSea, vUv).rgb, a); }`;
const portalFrag = /* glsl */ `uniform sampler2D uSea; uniform float uNear, uPart; uniform vec2 uRes; varying vec3 vN; varying vec3 vP;
void main(){ vec3 n = normalize(vN), v = normalize(-vP); float f = 1. - max(dot(n, v), 0.);
  vec3 c = texture2D(uSea, gl_FragCoord.xy/uRes*uPart).rgb; float g = dot(c, vec3(.4, .4, .2)); c = mix(vec3(g*1.1) + vec3(.088, .084, .086)*(1. - f*.5), c, uNear);
  float a = atan(n.y, n.x), body = smoothstep(.26, .82, f); vec3 metal = mix(vec3(.10, .082, .09), vec3(.40, .36, .38), smoothstep(-.3, .9, n.x*.8 - n.y*.35))*(.55 + .45*sin(f*9. + a*2.));
  c = mix(c, metal, body*.8*(1. - uNear*.6));
  float ring = smoothstep(.5, .57, f)*smoothstep(.8, .7, f), thin = smoothstep(.82, .87, f)*smoothstep(1., .95, f);
  c += ring*(smoothstep(.55, .1, abs(a - .25)) + .8*smoothstep(.3, .05, abs(abs(a) - 2.75)))*.8 + thin*(.5 + .5*smoothstep(.9, .2, abs(abs(a) - 2.4)));
  c += smoothstep(.02, .0, abs(f - .44 - .05*sin(a*3.)))*smoothstep(.5, .1, abs(a + 2.6))*.5 + smoothstep(.02, .0, abs(f - .4 + .04*sin(a*4.)))*smoothstep(.4, .1, abs(a + .65))*.45;
  gl_FragColor = vec4(c, 1.); }`;
// Polished metal from one small cube map: a single lookup per pixel instead of a full physical material.
const metalVert = `varying vec3 vN; varying vec3 vP; varying vec2 vUv; void main(){ vUv = uv; mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = modelMatrix*instanceMatrix;
#endif
  vec4 w = m*vec4(position, 1.); vP = w.xyz; vN = mat3(m)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`;
const finish = /* glsl */ `
float g1(float x){ float i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(fract(sin(i*91.7)*43758.5), fract(sin((i + 1.)*91.7)*43758.5), f); }
// Hair-fine scratches: broken arcs that sit on the polish.
float scratch(vec3 n){ float s = 0.; vec3 a = normalize(vec3(.6, .5, .62)), b = normalize(vec3(-.7, .35, .4)), c = normalize(vec3(.15, -.8, .55));
  s += smoothstep(.007, .001, abs(dot(n, a) - .52))*step(.52, g1(atan(n.x, n.y)*31.)); s += smoothstep(.006, .001, abs(dot(n, b) - .3))*step(.58, g1(atan(n.y, n.z)*43.)); s += smoothstep(.006, .001, abs(dot(n, c) - .66))*step(.5, g1(atan(n.x, n.z)*37.)); return s; }
float edgeLight(float f){ return smoothstep(.84, .95, f)*smoothstep(1.01, .975, f); }`;
const metalFrag = `uniform samplerCube uEnv; uniform sampler2D uText; uniform vec2 uRepeat; uniform float uHasText; varying vec3 vN; varying vec3 vP; varying vec2 vUv; ${finish}
void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); float f = 1. - max(dot(n, v), 0.); vec3 c;
  if (uHasText > .5) {
    // Drawn metal: the reflection is smeared a little along the length and carries lengthwise grain.
    c = textureCube(uEnv, r, .9).rgb; float grain = g1(vUv.y*46.)*.5 + g1(vUv.y*131.)*.32 + g1(vUv.y*17. + vUv.x*3.)*.18; c *= mix(1., .5 + grain*1., smoothstep(1.2, .05, c.g));
    c += texture2D(uText, vUv*uRepeat).rgb*.62;
  } else { c = textureCube(uEnv, r).rgb; c += scratch(n)*.3*(1. - f*.5); }
  c = mix(c, vec3(.44, .41, .43), edgeLight(f)*.75); c = c/(1. + max(c - .85, 0.)*.5); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

const lensVert = `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); vP = p.xyz; gl_Position = projectionMatrix*p; }`;
const lensFrag = `uniform sampler2D uTex; uniform samplerCube uEnv; varying vec3 vN; varying vec3 vP; ${finish}
void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n), e = normalize((viewMatrix*vec4(n, 0.)).xyz); float f = 1. - max(dot(n, v), 0.);
  vec2 q = e.xy*(.5 + .28*dot(e.xy, e.xy)); vec3 img = texture2D(uTex, q*vec2(.62, .95) + .5).rgb, room = textureCube(uEnv, r).rgb;
  img *= mix(.5, .84, smoothstep(.95, -.1, e.y)); vec3 c = mix(img, room, .08 + .9*smoothstep(.24, .86, f)); c += min(max(room - .9, 0.), 1.6)*.2*smoothstep(.02, .3, f);
  c += scratch(n)*.12*f; c = mix(c, vec3(.5, .47, .49), edgeLight(f)*.8); c = c/(1. + max(c - .85, 0.)*.5); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/** The wall of type behind the metal: letters cut with bursts and scallops. */
function wall(word: string) {
  const c = document.createElement('canvas');
  c.width = 2400;
  c.height = 1800;
  const x = c.getContext('2d')!,
    hot = '#ff3d0a';
  x.fillStyle = hot;
  x.fillRect(0, 0, 2400, 1800);
  const star = (cx: number, cy: number, r: number, teeth: number, depth: number) => {
    x.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / teeth) * Math.PI,
        q = i % 2 ? r - depth : r;
      x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    x.closePath();
    x.fill();
  };
  const petals = (cx: number, cy: number, r: number, count: number) => {
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.fill();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      x.beginPath();
      x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, ((Math.PI * r) / count) * 1.08, 0, 7);
      x.fill();
    }
  };
  x.textBaseline = 'alphabetic';
  x.font = '900 860px "Inter Tight Variable", Arial';
  const letters = [...word.toUpperCase()];
  [
    [-160, 700],
    [-560, 1390],
    [-260, 2080],
  ].forEach(([start, base], row) => {
    let px = start;
    let i = row;
    while (px < 2500) {
      const ch = letters[i % letters.length],
        w = x.measureText(ch).width;
      x.fillStyle = '#fff';
      if ((i + row) % 4 === 1) {
        star(px + w / 2, base - 310, 370, 44, 60);
        x.fillStyle = hot;
        x.fillText(ch, px, base);
      } else if ((i + row) % 4 === 3) {
        petals(px + w / 2, base - 310, 310, 20);
        x.fillStyle = hot;
        x.fillText(ch, px, base);
      } else x.fillText(ch, px, base);
      px += w + 26;
      i++;
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** The room the metal reflects: a dark warm ceiling, scattered lamps, long softboxes and a pale floor. */
function dome() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(40, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
      fragmentShader: `varying vec3 vD;
    float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
    float box(vec2 p, vec2 c, vec2 s, float soft){ vec2 d = abs(vec2(mod(p.x - c.x + 3.14159, 6.28318) - 3.14159, p.y - c.y)) - s; return smoothstep(soft, -soft, max(d.x, d.y)); }
    void main(){ vec3 d = normalize(vD); float y = d.y, az = atan(d.z, d.x);
      vec3 c = mix(vec3(.0075, .0028, .0045), vec3(.030, .022, .025), smoothstep(.6, .0, y));
      c += vec3(.018, .014, .015)*step(.86, fract(az*3.8))*smoothstep(.05, .25, y)*smoothstep(.75, .4, y);
      vec3 floorc = vec3(.104, .095, .100)*(.45 + .75*n2(d.xz*2.4 + 5.) + .2*n2(d.xz*13.)); c = mix(c, floorc, smoothstep(.05, -.62, y)); c += vec3(.08, .075, .078)*smoothstep(-.55, -1., y);
      c += vec3(.050, .040, .043)*exp(-pow((y + .04)/.09, 2.))*(.2 + 1.3*n2(vec2(az*5., 2.)));
      for (float i = 0.; i < 22.; i++) { float a = i*2.39996 + h(vec2(i, 1.)), e = -.06 + .95*pow(h(vec2(i, 3.)), 1.4); vec3 l = normalize(vec3(cos(a), e, sin(a))); float ang = acos(clamp(dot(d, l), -1., 1.)), s = .016 + .05*pow(h(vec2(i, 9.)), 2.); c += (smoothstep(s*1.15, s*.45, ang)*(1.2 + 3.6*h(vec2(i, 5.))) + .07*exp(-ang*11.))*vec3(1., .975, .95); }
      vec2 q = vec2(az, asin(clamp(y, -1., 1.)));
      c += 5.2*box(q, vec2(.5, .98), vec2(.62, .055), .018) + 3.6*box(q, vec2(2.7, .80), vec2(.42, .045), .02) + 4.6*box(q, vec2(-1.7, .90), vec2(.75, .04), .014) + 1.1*box(q, vec2(-2.7, .34), vec2(.07, .30), .03) + 1.3*box(q, vec2(1.55, .30), vec2(.05, .26), .02) + .09*box(q, vec2(-.6, -.62), vec2(1.1, .16), .3);
      gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}
const cube = (size: number) =>
  new THREE.WebGLCubeRenderTarget(size, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    type: THREE.HalfFloatType,
  });

export class Front {
  private r: THREE.WebGLRenderer;
  private cam = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
  private flat = new THREE.Camera();
  private beams = new THREE.Scene();
  private metal = new THREE.Scene();
  private deep = new THREE.Scene();
  private pair: THREE.Mesh[];
  private group = new THREE.Group();
  private back: THREE.Mesh;
  private u: Record<string, THREE.IUniform>;
  private path: THREE.CatmullRomCurve3;
  private aim: THREE.CatmullRomCurve3;
  private w = 1;
  private h = 1;
  private blank = true;
  readonly sea: Sea;
  private portal = {
    uSea: { value: null as THREE.Texture | null },
    uNear: { value: 0 },
    uPart: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
  };
  private room = dome();
  private around: THREE.WebGLCubeRenderTarget;
  private polished: THREE.Object3D[] = [];
  private balls: THREE.Mesh[] = [];
  private live = false;
  private ray = new THREE.Raycaster();
  hover = -1;
  private canvas: HTMLCanvasElement;
  private then = 0;
  private owed = 0;
  private beat = 0;
  private slab: THREE.Mesh;
  private ring = new THREE.Group();
  private archive = new THREE.Scene();

  constructor(canvas: HTMLCanvasElement, tex: THREE.Texture[], word: string, tubeText: string, small: boolean) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.r.autoClear = false;
    const side = (c: string) => new THREE.MeshBasicMaterial({ color: c }),
      mats = [side('#050505'), side('#050505'), side('#2b2b2b'), side('#0b0b0b'), side('#171717'), side('#171717')];
    this.pair = [0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats);
      this.beams.add(m);
      return m;
    });

    // After the last project the covers fan out into a wheel around one black slab.
    const lc = document.createElement('canvas');
    lc.width = 1024;
    lc.height = 256;
    const lx = lc.getContext('2d')!;
    lx.fillStyle = '#171717';
    lx.fillRect(0, 0, 1024, 256);
    lx.fillStyle = '#a8a8a8';
    lx.font = '800 58px "Inter Tight Variable", Arial';
    lx.textAlign = 'center';
    lx.textBaseline = 'middle';
    lx.fillText('ALL WORK', 512, 132);
    const lt = new THREE.CanvasTexture(lc);
    lt.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshBasicMaterial({ map: lt });
    this.slab = new THREE.Mesh(new THREE.BoxGeometry(1, 0.25, 0.25), [
      side('#070707'),
      side('#070707'),
      side('#2c2c2c'),
      side('#0d0d0d'),
      face,
      face,
    ]);
    this.archive.add(this.slab, this.ring);
    const leaf = new THREE.PlaneGeometry(0.5, 0.3);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(leaf, new THREE.MeshBasicMaterial({ map: tex[i % tex.length], side: THREE.DoubleSide })),
        a = (i / 28) * Math.PI * 2;
      m.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0);
      m.rotation.set(0, 0, a);
      m.rotateX(1.32);
      this.ring.add(m);
    }

    const size = small ? 256 : 512,
      bare = cube(size),
      hall = new THREE.Scene();
    hall.add(this.room);
    new THREE.CubeCamera(0.1, 100, bare).update(this.r, hall);
    const env = bare.texture;
    this.around = cube(size);
    this.metal.add(this.group);
    this.sea = new Sea(small);
    this.portal.uSea.value = this.sea.target.texture;
    const label = document.createElement('canvas');
    label.width = 4096;
    label.height = 512;
    const x = label.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, 4096, 512);
    x.fillStyle = '#d6d1d3';
    x.font = '400 29px "Newsreader Variable", Georgia';
    const lw = x.measureText(tubeText).width;
    for (let i = 0; i * lw < 4096; i++) {
      x.fillText(tubeText, i * lw, 128);
      x.fillText(tubeText, i * lw + lw * 0.45, 384);
    }
    let s = 4242;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 20; i++) rnd();
    const words = new THREE.CanvasTexture(label);
    words.wrapS = words.wrapT = THREE.RepeatWrapping;
    words.anisotropy = 16;
    const chrome = (map: THREE.Texture | null, repeat: number, room: THREE.Texture) =>
      new THREE.ShaderMaterial({
        vertexShader: metalVert,
        fragmentShader: metalFrag,
        uniforms: {
          uEnv: { value: room },
          uText: { value: map },
          uHasText: { value: map ? 1 : 0 },
          uRepeat: { value: new THREE.Vector2(repeat, 1) },
        },
      });
    const knots: THREE.Vector3[] = [];
    // Each length of tube is a run of wide, slowly turning loops, like wire wound by hand.
    const strung: [THREE.Vector3, number][] = [];
    for (let k = 0; k < (small ? 5 : 7); k++) {
      const wide = k < 2,
        c = new THREE.Vector3((rnd() - 0.5) * 9, (rnd() - 0.5) * 4.6, wide ? 0.6 : -2.4 + rnd() * 3.6),
        run = new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.5)
          .normalize()
          .multiplyScalar(wide ? 10 : 2.5 + rnd() * 3.5);
      const turns = wide ? 1.7 : 2.2 + rnd() * 1.1,
        R0 = wide ? 3.7 + rnd() : 1.9 + rnd() * 1.1,
        ph = rnd() * 6.28,
        squash = 0.62 + rnd() * 0.34,
        e0 = new THREE.Euler((rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.7, rnd() * 6.28),
        sway = 0.5 + rnd() * 0.7,
        pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 70; i++) {
        const t = i / 70,
          a = ph + t * Math.PI * 2 * turns,
          R = R0 * (0.82 + 0.34 * Math.sin(t * 5.1 + ph)),
          q = new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R * squash, Math.sin(a * 0.5 + ph) * R * 0.3);
        pts.push(
          q
            .applyEuler(new THREE.Euler(e0.x + t * sway, e0.y + t * sway * 0.8, e0.z))
            .add(c)
            .addScaledVector(run, t - 0.5),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts),
        rad = wide ? 0.27 : 0.17 + rnd() * 0.075,
        len = curve.getLength();
      knots.push(pts[0], pts[70]);
      if (k === 3 || k === 5)
        for (let i = 0; i < 4; i++)
          strung.push([curve.getPointAt(0.42 + i * 0.06), 0.34 + 0.12 * Math.sin(i * 2.1 + k)]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, small ? 300 : 480, rad, small ? 14 : 22),
        chrome(words, len / (Math.PI * 2 * rad * 8), env),
      );
      this.group.add(tube);
    }
    const ball = new THREE.SphereGeometry(1, 56, 36),
      beads: THREE.Matrix4[] = [],
      bead = (x: number, y: number, z: number, k: number) =>
        beads.push(new THREE.Matrix4().makeScale(k, k, k).setPosition(x, y, z));
    knots.forEach((k) => bead(k.x, k.y, k.z, 0.36 + rnd() * 0.46));
    strung.forEach(([q, k]) => bead(q.x, q.y, q.z, k));
    for (let i = 0; i < 12; i++) bead((rnd() - 0.5) * 22, (rnd() - 0.5) * 13, -2 - rnd() * 6, 0.12 + rnd() * 0.3);
    const many = new THREE.InstancedMesh(ball, chrome(null, 1, this.around.texture), beads.length);
    beads.forEach((m, i) => many.setMatrixAt(i, m));
    many.frustumCulled = false;
    this.group.add(many);
    this.polished.push(many);
    // Three lenses hold project covers; the last sphere is the way out.
    const stops = [
      new THREE.Vector3(3.1, -0.9, 3.2),
      new THREE.Vector3(-3.6, 1.1, 3.4),
      new THREE.Vector3(1.4, 2.2, 4),
      new THREE.Vector3(-0.4, -1.2, 5),
    ];
    stops.forEach((p, i) => {
      const m = new THREE.Mesh(
        ball,
        i === 3
          ? new THREE.ShaderMaterial({ vertexShader: lensVert, fragmentShader: portalFrag, uniforms: this.portal })
          : new THREE.ShaderMaterial({
              vertexShader: metalVert,
              fragmentShader: lensFrag,
              uniforms: { uTex: { value: tex[i % tex.length] }, uEnv: { value: this.around.texture } },
            }),
      );
      m.position.copy(p);
      m.scale.setScalar(i === 3 ? 0.95 : 1.15);
      this.balls.push(m);
      this.group.add(m);
      this.polished.push(m);
    });
    const at = (v: THREE.Vector3, dx: number, dy: number, dz: number) => v.clone().add(new THREE.Vector3(dx, dy, dz));
    this.path = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, 8),
        new THREE.Vector3(0, 0, 14),
        at(stops[0], -0.9, 0.5, 5.2),
        at(stops[1], 1, -0.4, 4.9),
        at(stops[2], -0.6, -0.5, 4.8),
        at(stops[3], 0, 0.3, 4.6),
        at(stops[3], 0, 0, 1.12),
      ],
      false,
      'centripetal',
    );
    this.aim = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, 0),
        stops[0],
        stops[1],
        stops[2],
        stops[3],
        stops[3].clone(),
      ],
      false,
      'centripetal',
    );
    this.back = new THREE.Mesh(
      new THREE.PlaneGeometry(152, 114),
      new THREE.ShaderMaterial({
        depthWrite: false,
        transparent: true,
        uniforms: { uMap: { value: wall(word) }, uCut: { value: 0 } },
        vertexShader:
          'varying vec2 vUv; varying vec4 vC; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); vC = gl_Position; }',
        fragmentShader: `uniform sampler2D uMap; uniform float uCut; varying vec2 vUv; varying vec4 vC; void main(){ vec2 p = vC.xy/vC.w; float a = atan(p.y, p.x), r = length(p)*(1. + .1*abs(fract(a*7.) - .5)); if (r > uCut) discard; gl_FragColor = texture2D(uMap, vUv*2. - .5);
        #include <colorspace_fragment>
      }`,
      }),
    );
    this.back.position.z = -20;
    this.back.renderOrder = -1;
    this.metal.add(this.back);

    const v = (value: unknown) => ({ value });
    this.u = { uTime: v(0), uHole: v(0), uDrop: v(1), uSea: this.portal.uSea };
    const q = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: quad,
        fragmentShader: deep,
        uniforms: this.u,
        transparent: true,
        depthTest: false,
      }),
    );
    q.frustumCulled = false;
    this.deep.add(q);
  }
  resize(w: number, h: number, ratio: number) {
    this.w = w;
    this.h = h;
    this.r.setPixelRatio(ratio);
    this.sea.resize(w * ratio, h * ratio);
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.r.getDrawingBufferSize(this.portal.uRes.value);
  }

  /** The sea and the beams are light, so they are usable at once; the metal joins when its shaders are built. */
  private metalReady = false;
  async warm() {
    await this.sea.compile(this.r);
    for (const [s, c] of [
      [this.deep, this.flat],
      [this.beams, this.cam],
      [this.archive, this.cam],
    ] as const)
      await this.r.compileAsync(s, c);
    performance.mark('sea-ready');
  }
  async warmMetal() {
    await this.r.compileAsync(this.metal, this.cam);
    // One look around from the middle of the tangle, so the spheres mirror the tubes beside them.
    this.polished.forEach((o) => (o.visible = false));
    this.back.visible = false;
    this.metal.add(this.room);
    const eye = new THREE.CubeCamera(0.3, 100, this.around);
    eye.position.set(0.2, 0.2, 2.6);
    const auto = this.r.autoClear;
    this.r.autoClear = true;
    eye.update(this.r, this.metal);
    this.r.autoClear = auto;
    this.metal.remove(this.room);
    this.polished.forEach((o) => (o.visible = true));
    this.back.visible = true;
    this.metalReady = true;
    performance.mark('metal-ready');
  }

  /** Which project sphere is under this point of the screen (-1..1 each way); -1 when none is. */
  pick(x: number, y: number) {
    if (!this.live) return -1;
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.cam);
    const hit = this.ray.intersectObjects(this.balls, false)[0];
    return hit ? [0, 1, 2, -1][this.balls.indexOf(hit.object as THREE.Mesh)] : -1;
  }

  /** beam 0..1 opens the bar; metal 0..1 runs the last scene; menu 0..1 drops the water over the page. */
  render(wheel: number, beam: number, metal: number, menu: number, time: number) {
    const showBeam = beam > 0 && beam < 1,
      showMetal = this.metalReady && metal > 0 && metal < 0.99,
      sink = S(metal, 0.955, 0.985),
      showWheel = wheel > 0 && wheel < 1,
      showDeep = sink > 0 || menu > 0.001;
    this.live = showMetal && metal > 0.05 && !showDeep;
    if (!showWheel && !showBeam && !showMetal && !showDeep) {
      if (!this.blank) {
        this.r.clear();
        this.blank = true;
        this.canvas.style.visibility = 'hidden';
      }
      this.then = time;
      return;
    }
    if (this.blank) this.canvas.style.visibility = '';
    this.blank = false;
    this.r.clear();
    this.u.uTime.value = time;
    const dt = Math.min(Math.max(time - this.then, 0), 0.05);
    this.then = time;
    const open = showDeep || metal > 0.955;
    this.owed += dt;
    if (open || (metal > 0.16 && (this.beat ^= 1))) {
      this.sea.update(this.r, Math.min(this.owed, 0.05), time, open ? 1 : 0.6);
      this.portal.uPart.value = open ? 1 : 0.6;
      this.owed = 0;
    }
    this.portal.uNear.value = S(metal, 0.93, 0.97);
    if (showWheel) {
      const k = S(wheel, 0, 0.3) * (1 - S(wheel, 0.72, 1)),
        grow = this.w < 700 ? 0.62 : 1;
      this.cam.position.set(0, 0, 10);
      this.cam.rotation.set(0, 0, 0);
      this.slab.scale.setScalar(Math.max(L(2.55, 2.1, wheel) * (1 - S(wheel, 0.62, 0.95)) * grow, 0.0001));
      this.slab.rotation.set(wheel * 5.5, 0.25, 1.25 - wheel * 5.2);
      this.ring.scale.setScalar(Math.max(L(0.55, 1.1, S(wheel, 0, 0.5)) * grow, 0.001));
      this.ring.rotation.set(-0.12, 0.2, -wheel * 2.6);
      this.ring.children.forEach((m, i) => {
        const born = S(k * 1.6 - (((i * 11) % 28) / 28) * 0.6, 0, 0.6);
        m.scale.setScalar(Math.max(born, 0.0001));
      });
      this.r.render(this.archive, this.cam);
    }
    if (showBeam) {
      const unit = (2 * 10 * Math.tan((25 * Math.PI) / 180)) / this.h,
        W = this.w * unit,
        H = this.h * unit,
        size = 36 * unit,
        a = S(beam, 0, 0.5),
        b = S(beam, 0.5, 1);
      this.cam.position.set(0, 0, 10);
      this.cam.rotation.set(0, 0, 0);
      this.pair.forEach((m, i) => {
        const s = i ? 1 : -1;
        m.scale.set(W * L(0.9, 2.2, b), size, size);
        const inner = L(L(0.06, i ? -0.1 : -0.03, a), -0.75, b) * W;
        m.position.set(s * (inner + m.scale.x / 2), s * -L(L(0, 0.15, a), 0.5, b) * H, -size / 2);
        m.rotation.set(0.25 * a * (1 - b), s * -0.42 * a * (1 - b), s * -0.05 * a * (1 - b));
      });
      this.r.render(this.beams, this.cam);
    }
    if (showMetal) {
      const t = L(0, 1, Math.pow(S(metal, 0.02, 0.985) * 0.35 + metal * 0.65, 1.02)),
        enter = S(metal, 0, 0.13);
      this.path.getPoint(Math.min(t, 1), this.cam.position);
      this.cam.position.x += Math.sin(time * 0.3) * 0.08;
      this.cam.lookAt(this.aim.getPoint(Math.min(t, 1)));
      this.group.position.set((1 - enter) * 13, (1 - enter) * -7, (1 - enter) * 3);
      this.group.rotation.set(
        Math.sin(time * 0.11) * 0.05 * (1 - S(metal, 0.7, 0.9)),
        (1 - enter) * -0.9 + Math.sin(time * 0.13) * 0.08 * (1 - S(metal, 0.7, 0.9)),
        (1 - enter) * 0.6,
      );
      (this.back.material as THREE.ShaderMaterial).uniforms.uCut.value = S(metal, 0.12, 0.21) * 1.7;
      this.back.position.set(this.cam.position.x * 1.1 - 3 + metal * 6, this.cam.position.y + metal * 2, -20);
      this.balls.forEach((m, i) => {
        if (i < 3) m.scale.setScalar(m.scale.x + ((i === this.hover ? 1.24 : 1.15) - m.scale.x) * 0.14);
      });
      this.r.render(this.metal, this.cam);
    }
    if (showDeep) {
      this.u.uHole.value = sink > 0 ? sink : 1;
      this.u.uDrop.value = sink > 0 ? 1 : menu;
      this.r.render(this.deep, this.flat);
    }
  }
}
