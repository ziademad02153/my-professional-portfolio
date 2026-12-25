import * as THREE from 'three';
import type { Project, Prop } from '../../data/content';

// Each project owns a rosette: flat arcs cut from circles that all pass near one centre.
const vert = /* glsl */ `
uniform float uTime, uD, uIntro, uInk;
attribute vec4 aArc; attribute vec4 aLook; attribute vec4 aRand; // arc: radius, angle, start, length. look: width, kind, tilt, lift
varying vec2 vUv; varying vec4 vRand; varying float vKind, vLen, vWidth;
void main(){
  float out1 = max(uD, 0.), in1 = max(-uD, 0.), kind = aLook.y, hair = step(2.5, kind)*step(kind, 3.5);
  float stag = aRand.x*.3;
  float shown = (1. - smoothstep(.2 + stag*.8, .74 + stag*.8, out1))*(1. - smoothstep(.18 + stag*.6, .8 + stag*.5, in1));
  float len = aArc.w*mix(1., 1.35, uIntro)*shown;
  float slide = uTime*mix(.03, .1, aRand.y) + uD*(1.4 + aRand.z*1.6);
  float th = aArc.y + aArc.z + slide + (position.x - (uD > 0. ? 0. : 1.))*len;
  float R = aArc.x*mix(1., mix(1.7, 1.1, hair), uIntro);
  vec2 c = vec2(cos(aArc.y), sin(aArc.y))*R*mix(1.02, .72, aRand.z*(1. - hair)), n = vec2(cos(th), sin(th));
  // The band turns over as it travels, so its width swells and thins like a pen stroke.
  float turn = mix(.28 + .85*abs(sin(th*.85 + aRand.w*6.28 + uTime*.05)), .95, uIntro*.8);
  float w = aLook.x*R*mix(turn, 1., hair);
  vec3 p = vec3(c + n*(R + position.y*w), 0.);
  p.z = sin(th - aArc.y)*R*aLook.z + position.y*w*aLook.w + length(p.xy)*.1;
  float spin = uTime*.035 - uD*1.15; mat2 rot = mat2(cos(spin), sin(spin), -sin(spin), cos(spin));
  p.xy = rot*p.xy;
  p *= 1. + in1*1.5 - out1*.5;
  p.z += in1*3.5*aRand.w;
  vUv = vec2(position.x, position.y + .5); vRand = aRand; vKind = kind; vLen = len*R; vWidth = w;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.);
}`;
const frag = /* glsl */ `
uniform sampler2D uTex; uniform float uInk, uFade, uRatio, uHigh; uniform vec4 uLeft, uRight, uMiddle; uniform float uHush;
float away(vec2 p, vec4 b, float soft){ vec2 d = max(b.xy - p, p - b.zw); return smoothstep(0., soft, max(d.x, d.y)); }
varying vec2 vUv; varying vec4 vRand; varying float vKind, vLen, vWidth;
float h1(float n){ return fract(sin(n*91.7)*43758.5); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5); }
float px(float d){ return 1. - smoothstep(.35, 1.35, d/max(fwidth(d), 1e-6)); }
void main(){
  float u = vUv.x*vLen, b = vUv.y, k = vKind, ends = min(vUv.x, 1. - vUv.x);
  vec4 body = vec4(0.), line = vec4(vec3(.66), max(max(px(b), px(1. - b)), px(ends))*.95);
  if (vRand.z < .42) line.a = 0.;               // the opening keeps only some of the outlines
  float cu = u*.1 + vRand.y*4.;
  vec3 tint = texture2D(uTex, vec2(cu, .5)).rgb; float g = dot(tint, vec3(.33)); tint = clamp(mix(vec3(g), tint, 1.35), 0., 1.);
  if (k < .5) {                                 // wing: a soft black core with a sheer tinted sheet on one side
    float c0 = .3, q = b - c0, core = exp(-q*q/(q < 0. ? .021 : .016)), glow = exp(-pow((q - .17)/.12, 2.));
    float sheet = step(0., q)*mix(.66, .2, clamp(q/.7, 0., 1.))*(.85 + .15*sin(u*2. + vRand.x*9.));
    vec3 col = mix(mix(vec3(.6), tint, .5), tint, glow); col = mix(col, vec3(.015), smoothstep(.12, .85, core));
    body = vec4(col, max(max(core, sheet), glow*.9));
    if (vRand.w > .74) { float dash = step(.35, fract(u*4.))*px(abs(q + .02)); body = mix(body, vec4(1.), dash); }
  } else if (k < 1.5) {                         // film: thin coloured tracks run side by side
    float tr = floor(b*9.), r = h1(tr + vRand.x*50.);
    vec3 col = texture2D(uTex, vec2(cu + r*.08, .15 + .7*r)).rgb; float cell = h2(vec2(floor(u*mix(.5, 1.9, r) + r*9.), tr + vRand.z*30.));
    col = mix(col, vec3(.04), step(.84, cell)); col = mix(col, vec3(.97), step(.95, cell));
    float round = sin(b*3.14159); col *= .35 + .8*round; col += pow(max(sin(b*3.14159 + .5), 0.), 24.)*.35;
    body = vec4(col, 1.);
  } else if (k < 2.5) {                         // printed dashes, dense in the middle and breaking up at the edge
    float t = b*7., tr = floor(t), r = h1(tr + vRand.z*20.), mask = h2(vec2(floor(u*3.), tr + vRand.x*40.));
    float dash = step(.4, fract(u*mix(5., 16., r) + r*5.))*step(.25 + .5*abs(b - .5)*2., mask + .2);
    body = vec4(mix(vec3(.07), tint*.8, step(.62, r)), dash*step(abs(fract(t) - .5), .22)*.85);
  } else if (k < 3.5) {                         // hairline
    float d = abs(b - .5); body = vec4(mix(vec3(.06), tint*.45, step(.7, vRand.y)), px(d)*.8*step(.12, fract(u*.22 + vRand.x) + step(.4, vRand.y)));
    line = vec4(vec3(.72), px(d)*.5*step(.6, vRand.z));
  } else {                                      // wire strung with black blocks
    float block = step(.9, h1(floor(u*2.4) + vRand.x*60.)), wire = px(abs(b - .5));
    body = vec4(vec3(.03), max(wire*.85, block*step(abs(b - .5), .3 + .2*fract(u*2.4)))); body = mix(body, vec4(vec3(.7), .3*step(.5, b)), (1. - max(wire, block))*step(.6, h1(floor(u*.7) + vRand.y*9.)));
  }
  vec4 c = mix(line, body, uInk); c.a *= uFade;
  vec2 at = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y)/uRatio;
  c.a *= mix(.1, 1., min(away(at, uLeft, 46.), away(at, uRight, 46.)))*mix(1., mix(.12, 1., away(at, uMiddle, 130.)), uHush);
  if (c.a < .004) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

const propVert = `varying vec3 vN; varying vec2 vUv; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vUv = uv; vec4 p = modelViewMatrix*vec4(position,1.); vP = p.xyz; gl_Position = projectionMatrix*p; }`;
const propFrag = `uniform sampler2D uTex; uniform float uPlain; varying vec3 vN; varying vec2 vUv; varying vec3 vP;
void main(){ vec3 n = normalize(vN), l = normalize(vec3(-.4,.8,.7)); vec3 h = normalize(l - normalize(vP));
 vec3 c = mix(texture2D(uTex, vUv*vec2(1.,.8)+.1).rgb, vec3(.05), uPlain); c *= .3 + .85*max(dot(n,l),0.); c += pow(max(dot(n,h),0.),50.)*.7 + pow(1.-abs(n.z),3.)*.12; gl_FragColor = vec4(c,1.);
 #include <colorspace_fragment>
}`;
function propGeometry(p: Prop): THREE.BufferGeometry {
  if (p === 'ball') return new THREE.SphereGeometry(0.72, 40, 28);
  if (p === 'disc') return new THREE.CylinderGeometry(0.95, 0.95, 0.05, 64);
  if (p === 'cube') return new THREE.BoxGeometry(1, 1, 1);
  if (p === 'ring') return new THREE.TorusGeometry(0.62, 0.24, 24, 64);
  if (p === 'gem') return new THREE.IcosahedronGeometry(0.85, 0);
  return new THREE.CylinderGeometry(0.42, 0.42, 1.2, 40);
}
function numberTexture(n: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const x = c.getContext('2d')!;
  x.font = '800 150px "Inter Tight Variable", Arial';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineWidth = 2.5;
  x.strokeStyle = '#999';
  x.strokeText(String(n).padStart(2, '0'), 128, 100);
  return new THREE.CanvasTexture(c);
}

interface Rosette {
  group: THREE.Group;
  u: Record<string, THREE.IUniform>;
  props: THREE.Mesh[];
  tag: THREE.Mesh;
}

export class Vortex {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  pointer = { x: 0, y: 0 };
  private sets: Rosette[];
  private root = new THREE.Group();
  private look = { x: 0, y: 0 };
  /** Screen boxes, in CSS pixels, where words sit. */
  readonly quiet = {
    uLeft: { value: new THREE.Vector4() },
    uRight: { value: new THREE.Vector4() },
    uMiddle: { value: new THREE.Vector4() },
    uHush: { value: 0 },
    uRatio: { value: 1 },
    uHigh: { value: 1 },
  };

  constructor(projects: Project[], tex: THREE.Texture[]) {
    this.cam.position.z = 10;
    this.scene.add(this.root);
    const strip = new THREE.PlaneGeometry(1, 1, 128, 1);
    strip.translate(0.5, 0, 0);
    this.sets = projects.map((p, i) => {
      let s = 1234 + i * 777;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 9; k++) r();
      const arc: number[] = [],
        look: number[] = [],
        rand: number[] = [];
      // radius, how many, width relative to radius, arc length in radians
      const rings = [
        [0.34, 5, 0.3, 3.6],
        [0.8, 5, 0.21, 3.3],
        [1.45, 6, 0.165, 2.9],
        [2.4, 6 + (i % 2), 0.135, 2.4],
        [4.3, 6, 0.1, 1.7],
      ];
      rings.forEach(([R, count, width, len], ring) => {
        for (let j = 0; j < count; j++) {
          const roll = r(),
            kind = roll < (i ? 0.56 : 0.3) ? 0 : roll < 0.7 ? 1 : roll < 0.86 ? 2 : 4;
          arc.push(
            R * (0.86 + r() * 0.3),
            (j / count) * Math.PI * 2 + ring * 0.7 + r() * 0.35,
            -0.4 + r() * 1.3,
            len * (0.7 + r() * 0.65),
          );
          look.push(
            width * (0.55 + r() * 0.9) * (kind === 1 ? 0.62 : kind === 0 ? 1.55 : 1),
            kind,
            0.12 + r() * 0.34,
            (r() - 0.5) * 1.6,
          );
          rand.push(r(), r(), r(), r());
        }
      });
      for (let j = 0; j < 9; j++) {
        arc.push(6 + r() * 18, (j / 9) * Math.PI * 2 + r() * 0.4, -2.6 + r() * 2, 1.2 + r() * 1.6);
        look.push(0.02, 3, 0.1 + r() * 0.2, 0);
        rand.push(r(), r(), r(), r());
      }
      const g = new THREE.InstancedBufferGeometry();
      g.index = strip.index;
      g.setAttribute('position', strip.attributes.position);
      g.instanceCount = arc.length / 4;
      (
        [
          ['aArc', arc],
          ['aLook', look],
          ['aRand', rand],
        ] as const
      ).forEach(([k, a]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), 4)));
      const u = {
        uTime: { value: 0 },
        uD: { value: 0 },
        uIntro: { value: 0 },
        uInk: { value: 1 },
        uFade: { value: 1 },
        ...this.quiet,
        uTex: { value: tex[i] },
      };
      const arcs = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: u,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      arcs.frustumCulled = false;
      const group = new THREE.Group();
      group.add(arcs);
      this.root.add(group);
      const mat = new THREE.ShaderMaterial({
        vertexShader: propVert,
        fragmentShader: propFrag,
        uniforms: { uTex: { value: tex[i] }, uPlain: { value: p.prop === 'disc' ? 0.85 : 0 } },
      });
      const props = [1, 0.5].map((k) => {
        const m = new THREE.Mesh(propGeometry(p.prop), mat);
        m.userData.k = k;
        m.renderOrder = 2;
        group.add(m);
        return m;
      });
      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.82),
        new THREE.MeshBasicMaterial({
          map: numberTexture(i + 1),
          transparent: true,
          depthTest: false,
          side: THREE.DoubleSide,
        }),
      );
      group.add(tag);
      return { group, u, props, tag };
    });
  }

  resize(w: number, h: number) {
    this.cam.aspect = w / h;
    this.cam.position.z = w < h ? 13 : 10;
    this.cam.updateProjectionMatrix();
  }

  /** p: 0 is the opening, 1..n are projects, beyond n the last one leaves. */
  update(p: number, time: number, reveal: number) {
    this.look.x += (this.pointer.x - this.look.x) * 0.05;
    this.look.y += (this.pointer.y - this.look.y) * 0.05;
    this.root.rotation.set(-0.42 + this.look.y * 0.1, 0.16 + this.look.x * 0.14, 0);
    this.sets.forEach(({ group, u, props, tag }, i) => {
      const first = i === 0 && p < 1,
        d = first ? 0 : p - (i + 1);
      group.visible = Math.abs(d) < 0.97;
      if (!group.visible) return;
      const intro = first ? 1 - THREE.MathUtils.smoothstep(p, 0.1, 1) : 0,
        ink = first ? THREE.MathUtils.smoothstep(p, 0.2, 0.75) : 1;
      u.uTime.value = time;
      u.uD.value = first ? -(1 - Math.max(reveal, Math.min(p * 2.2, 1))) * 0.9 : d;
      u.uIntro.value = intro;
      u.uInk.value = ink;
      const size = (1 - THREE.MathUtils.smoothstep(Math.abs(d), 0.25, 0.8)) * ink;
      props.forEach((m, j) => {
        const a = time * (0.22 + j * 0.12) + j * 2.6 + i * 1.3 - d * 3,
          R = (j ? 1.7 : 2.9) * (1 + Math.max(-d, 0) * 1.4 - Math.max(d, 0) * 0.6);
        m.position.set(Math.cos(a) * R, Math.sin(a) * R * 0.9, 0.7 + Math.sin(a * 1.3) * 0.8);
        m.rotation.set(time * 0.6 + d * 4, time * 0.45 + j, 0.4);
        m.scale.setScalar(Math.max(m.userData.k * size, 0.0001));
      });
      const a = -time * 0.12 + i + d * 2;
      tag.position.set(Math.cos(a) * 3.4, Math.sin(a) * 3, 0);
      tag.rotation.set(0.7, a, 0.3 + a * 0.5);
      tag.scale.setScalar(Math.max(size, 0.0001));
    });
  }
}
