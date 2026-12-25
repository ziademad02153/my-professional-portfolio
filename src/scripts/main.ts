import * as THREE from 'three';
import { person, projects, tubeText } from '../data/content';
import { Portrait } from './scenes/portrait';
import { drawCover } from './scenes/covers';
import { Front } from './scenes/front';
import { Storm } from './scenes/storm';
import { Vortex } from './scenes/vortex';

history.scrollRestoration = 'manual';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches,
  root = document.documentElement,
  n = projects.length;
let w = innerWidth,
  h = innerHeight,
  step = 1,
  at = { plan: 0, say: 0, storm: 0, cards: 0, metal: 0, end: 0 };
await document.fonts.ready
  .then(() =>
    Promise.all([
      document.fonts.load('900 40px "Inter Tight Variable"'),
      document.fonts.load('300 40px "Newsreader Variable"'),
    ]),
  )
  .catch(() => {});

// Screenshots fill the covers, the wheel and the lenses; an abstract in each project's colours feeds the ribbons.
const art = projects.map((p, i) => {
    const c = document.createElement('canvas');
    drawCover(c, p, i);
    return c;
  }),
  shots = $$<HTMLImageElement>('.cover img');
async function photos() {
  return Promise.all(
    shots.map(async (img, i) => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 576;
      try {
        await img.decode();
        c.getContext('2d')!.drawImage(img, 0, 0, 1024, 576);
      } catch {
        return art[i];
      }
      return c;
    }),
  );
}
const face = $<HTMLAnchorElement>('.me');
let portrait: Portrait | null = null;
Portrait.make($<HTMLCanvasElement>('canvas', face), '/me.bin')
  .then((b) => {
    portrait = b;
  })
  .catch((e) => {
    face.classList.add('plain');
    console.warn('Portrait is off:', e);
  });
let gl: { back: THREE.WebGLRenderer; vortex: Vortex; storm: Storm | null; front: Front | null } | null = null;
const paint = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r))),
  small = Math.min(w, h) < 600;
const make = (from: HTMLCanvasElement[]) =>
  from.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
await paint(); // the name and the buttons are on screen before any 3D starts
try {
  const back = new THREE.WebGLRenderer({
    canvas: $<HTMLCanvasElement>('#back'),
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  gl = { back, vortex: new Vortex(projects, make(art)), storm: null, front: null };
  await back.compileAsync(gl.vortex.scene, gl.vortex.cam);
} catch (e) {
  console.warn('3D is off:', e);
}

// ---- Letters flick on inside small boxes, then settle.
function boxIn(el: HTMLElement) {
  if (still || el.dataset.busy) return;
  const text = el.textContent!;
  el.dataset.busy = '1';
  el.setAttribute('aria-label', text);
  el.innerHTML = [...text].map((c) => `<i aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</i>`).join('');
  $$('i', el).forEach((i, k) => {
    const d = k * 22 + Math.random() * 120;
    i.classList.add('off');
    setTimeout(() => i.classList.replace('off', 'box'), d);
    setTimeout(() => i.classList.remove('box'), d + 150 + Math.random() * 200);
  });
  setTimeout(
    () => {
      el.textContent = text;
      el.removeAttribute('aria-label');
      delete el.dataset.busy;
    },
    text.length * 22 + 520,
  );
}
const seen = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        boxIn(e.target as HTMLElement);
        seen.unobserve(e.target);
      }
    }),
  { threshold: 0.6 },
);
$$('.kit h3 span').forEach((e) => seen.observe(e));

// ---- Closing links surface as blobs that sharpen into words.
const melt = $<SVGFEGaussianBlurElement>('#melt feGaussianBlur'),
  gain = $<SVGFEFuncAElement>('#melt feFuncA');
let melting = 0;
function surface() {
  const from = performance.now(),
    id = ++melting;
  if (still) return;
  root.classList.add('melting');
  const run = (now: number) => {
    if (id !== melting) return;
    const t = clamp((now - from - 150) / 1000),
      k = 1 - Math.pow(1 - t, 3);
    melt.setAttribute('stdDeviation', `${(1 - k) * 15} ${(1 - k) * 4}`);
    gain.setAttribute('slope', String(1 + (1 - k) * 13));
    gain.setAttribute('intercept', String(-(1 - k) * 3.6));
    if (t < 1) requestAnimationFrame(run);
    else root.classList.remove('melting');
  };
  requestAnimationFrame(run);
}
new MutationObserver(() => {
  const up = root.matches('.sunk, .menu-open');
  if (up !== shown) {
    shown = up;
    if (up) surface();
  }
}).observe(root, { attributes: true, attributeFilter: ['class'] });
let shown = false;

// ---- The arc. Dates climb while names descend, so the two sides turn like one wheel.
const items = $$<HTMLLIElement>('.works li').map((li) => ({
  li,
  when: $('.when', li),
  name: $('.name', li),
  cover: $<HTMLButtonElement>('.cover', li),
}));
const backCanvas = $('#back'),
  pool = $('.pool'),
  echo = $('.echo'),
  bar = $('.bar'),
  intro = $('.intro'),
  work = $('.work'),
  cues = $$('.cue'),
  rest = $('.rest');
const ghosts = items.map(({ when, name }) => {
  const a = when.cloneNode(true) as HTMLElement,
    b = name.cloneNode(true) as HTMLElement;
  echo.append(a, b);
  return [a, b];
});
let active = -1;
function layout(p: number) {
  const on = p < n + 3;
  work.style.visibility = on ? 'visible' : 'hidden';
  intro.style.visibility = p < 0.6 ? 'visible' : 'hidden';
  if (!on) {
    items.forEach(({ cover }) => (cover.style.visibility = 'hidden'));
    return;
  }
  const phone = w < 700,
    R = h * 0.572,
    gap = h * 0.0586,
    edge = phone ? 14 : w * 0.13,
    k = phone ? 0.3 : 1,
    c = Math.max(p, 0.35) - 1,
    show = ramp(p, 0, 0.35);
  const place = (el: HTMLElement, y: number, s: number) => {
    const x = edge + (R - Math.sqrt(Math.max(R * R - y * y, 0))) * k;
    el.style.transform = `translate3d(${x * s}px,${y}px,0) translateY(-50%)`;
    el.style.opacity = String(Math.abs(y) > R * 0.97 ? 0 : phone ? show : 1);
  };
  items.forEach(({ when, name, cover }, i) => {
    const d = i - c;
    place(when, d * gap, 1);
    place(name, -d * gap, -1);
    ghosts[i][0].style.transform = when.style.transform;
    ghosts[i][1].style.transform = name.style.transform;
    // The last cover stays put and tips over, handing its place to the wheel.
    const over = Math.max(p - n, 0),
      y = (i - Math.min(c, n - 1)) * h * 0.52 - (i < n - 1 ? over * h * 0.52 : 0) + (1 - ramp(p, 0.1, 1)) * h * 0.3,
      tip = i === n - 1 ? ramp(over, 0.08, 0.5) : 0;
    cover.style.transform = `translate3d(-50%,-50%,0) translate3d(0,${y}px,0)${tip ? ` perspective(900px) rotateZ(${-tip * 62}deg) rotateX(${tip * 78}deg)` : ''}`;
    cover.style.visibility =
      p > 0.08 && Math.abs(y) < h * 0.8 && tip < 1 && (!gl?.front || over < 0.5) ? 'visible' : 'hidden';
  });
  if (gl) {
    const q = gl.vortex.quiet,
      bend = (d: number) => (R - Math.sqrt(Math.max(R * R - d * d * gap * gap, 0))) * k,
      reach = edge + Math.max(bend(c + 1), bend(n - 1 - c)),
      lw = phone ? 78 : 96,
      rw = phone ? 118 : 152,
      mid = h / 2,
      top = (c + 1.5) * gap,
      low = (n - 0.5 - c) * gap;
    q.uLeft.value.set(edge - 8, mid - top, reach + lw, mid + low);
    q.uRight.value.set(w - reach - rw, mid - low - gap * 1.35, w - edge + 8, mid + top);
    q.uMiddle.value.set(w / 2 - Math.min(w * 0.42, 330), h / 2 - 96, w / 2 + Math.min(w * 0.42, 330), h / 2 + 104);
    q.uHush.value = 1 - ramp(p, 0, 0.4);
  }
  place(rest, -(n + 0.42 - c) * gap, -1);
  {
    const seen = Number(rest.style.opacity) > 0.5,
      a = $('a', rest);
    a.tabIndex = seen ? 0 : -1;
    a.style.pointerEvents = seen ? '' : 'none';
  }
  place(cues[0], -(c + 1) * gap, 1);
  if (show < 1) {
    cues[0].style.opacity = String(show);
    items.forEach(({ when }) => (when.style.opacity = String(ramp(show, 0.5, 1))));
  } // the portrait has this side until the page moves
  place(cues[1], (c + 1) * gap, -1);
  bar.style.setProperty('--open', String(ramp(p, 0.12, 0.8)));
  bar.style.visibility = p > n + 1.3 && gl?.front ? 'hidden' : '';
  intro.style.opacity = String(1 - show);
  intro.inert = p > 0.3;
  const now = p > 0.5 && p < n + 0.5 ? Math.round(p) - 1 : -1;
  if (now !== active) {
    active = now;
    items.forEach(({ li }, i) => li.toggleAttribute('data-active', i === now));
    if (now >= 0) boxIn(ghosts[now][1]);
  }
}

// ---- One smooth scroll position drives the page and both canvases, so nothing drifts apart.
let y = scrollY,
  goal = y,
  wrote = y;
const max = () => root.scrollHeight - h,
  stop = (i: number) => i * step;
const go = (to: number) => {
  goal = clamp(to, 0, max());
  if (still) {
    y = goal;
    scrollTo(0, y);
  }
};
const overlay = () => root.classList.contains('menu-open') || dialog.open || proof.open;
addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || still) return;
    e.preventDefault();
    if (overlay()) return;
    goal = clamp(goal + clamp(e.deltaY * (e.deltaMode ? 32 : 1), -400, 400), 0, max());
  },
  { passive: false },
);
addEventListener(
  'scroll',
  () => {
    if (Math.abs(scrollY - wrote) > 2) {
      y = goal = wrote = scrollY;
    }
  },
  { passive: true },
);

// Sharpness follows the machine: never more than about two million pixels, and less if frames start slipping.
let quality = 1,
  slow = 0;
const ratio = () => Math.max(Math.min(devicePixelRatio, 1.5, Math.sqrt(2.1e6 / (w * h))) * quality, 0.5);
function pace(ms: number) {
  slow = ms > 21 && ms < 200 ? slow + 1 : Math.max(slow - 0.34, 0);
  if (slow > 22 && quality > 0.62) {
    quality -= 0.13;
    slow = -40;
    if (gl) {
      gl.vortex.quiet.uRatio.value = ratio();
      gl.vortex.quiet.uHigh.value = h * ratio();
      gl.back.setPixelRatio(ratio());
      gl.front?.resize(w, h, ratio());
    }
  }
}
let lively = true,
  drawn = -1,
  time = 0,
  last = performance.now(),
  reveal = still ? 1 : 0,
  menuAt = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1);
  if (!document.hidden && time > 4) pace(now - last);
  last = now;
  if (!still) {
    time += dt;
    reveal += (1 - reveal) * (1 - Math.exp(-dt * 2.2));
  }
  if (Math.abs(goal - y) > 0.3) {
    y += (goal - y) * (1 - Math.exp(-dt * 6.5));
    wrote = Math.round(y);
    scrollTo(0, wrote);
  }
  const p = y / step,
    wet = gl?.storm && at.storm - y < 0 && y < at.metal + h ? pool.getBoundingClientRect() : null;
  if (p !== drawn) layout((drawn = p));
  menuAt += ((root.classList.contains('menu-open') ? 1 : 0) - menuAt) * (still ? 1 : 1 - Math.exp(-dt * 5));
  const m = ramp(y, at.metal, at.end),
    stormTop = at.storm - y;
  root.classList.toggle('sunk', m > 0.972);
  root.classList.toggle('framed', stormTop < h * 0.6 && m < 0.2);
  footer.inert = !(m > 0.972 || root.classList.contains('menu-open'));
  const small = ramp(p, 0.04, 0.42);
  face.classList.toggle('tiny', small > 0.6);
  portrait?.render(small, w, dt, still);
  if (!gl) return;
  const busy = p < n + 0.97 || (stormTop < h * 1.05 && m < 0.22);
  if (busy !== lively) {
    lively = busy;
    backCanvas.style.visibility = busy ? '' : 'hidden';
  }
  if (busy) gl.back.clear();
  if (p < n + 0.97) {
    gl.vortex.update(p, time, reveal);
    gl.back.render(gl.vortex.scene, gl.vortex.cam);
  }
  if (gl.storm && stormTop < h * 1.05 && m < 0.22) {
    gl.storm.update(stormTop, y, w, h, time);
    gl.back.render(gl.storm.scene, gl.storm.cam);
    if (wet && wet.top < h && wet.bottom > 0) gl.storm.pour(gl.back, wet, h, time);
  }
  gl.front?.render(ramp(p, n + 0.36, n + 1.75), ramp(p, n + 1.3, n + 1.3 + (h * 1.75) / step), m, menuAt, time);
  aim();
}

function resize() {
  w = innerWidth;
  h = innerHeight;
  portrait?.resize();
  const p = y / step;
  step = h * (w < 700 ? 0.5 : 0.42);
  $('.track').style.height = `${step * (n + 1.35) + h * 0.5}px`;
  const top = (s: string) => $(s).getBoundingClientRect().top + scrollY;
  at = {
    plan: top('.plan'),
    say: top('.say'),
    storm: top('.storm'),
    cards: top('.cards'),
    metal: top('.cards') + h * 0.45,
    end: root.scrollHeight - h,
  };
  if (gl) {
    gl.vortex.quiet.uRatio.value = ratio();
    gl.vortex.quiet.uHigh.value = h * ratio();
    gl.back.setPixelRatio(ratio());
    gl.back.setSize(w, h, false);
    gl.back.autoClear = false;
    gl.vortex.resize(w, h);
    drawn = -1;
    gl.front?.resize(w, h, ratio());
    gl.storm?.drawText($$('[data-warp]'), w, scrollY);
  }
  if (p > 0 && p < n + 0.5) {
    y = goal = wrote = Math.round(p * step);
    scrollTo(0, y);
  }
}
let sized = 0;
addEventListener('resize', () => {
  if (innerWidth === w && Math.abs(innerHeight - h) < 120 && w < 700) return;
  clearTimeout(sized);
  sized = window.setTimeout(resize, 80);
});
if (!still)
  addEventListener('pointermove', (e) => {
    if (portrait) portrait.mouse = { x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' };
    if (!gl) return;
    gl.front?.sea.stir(e.clientX / w, 1 - e.clientY / h);
    if (e.pointerType === 'mouse') {
      gl.vortex.pointer.x = (e.clientX / w) * 2 - 1;
      gl.vortex.pointer.y = (e.clientY / h) * 2 - 1;
    }
  });

// ---- Menu, links, keys
if (!still) {
  document.documentElement.addEventListener('pointerleave', () => {
    if (portrait) portrait.mouse.on = false;
  });
  face.addEventListener('click', () => {
    if (y < 4) portrait?.scatter();
  });
}
const footer = $('.deep'),
  button = $<HTMLButtonElement>('#menu-button'),
  dialog = $<HTMLDialogElement>('#case');
function setMenu(open: boolean) {
  root.classList.toggle('menu-open', open);
  button.setAttribute('aria-expanded', String(open));
  $('.label', button).textContent = open ? 'CLOSE' : 'MENU';
  $('main').inert = open;
}
button.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    e.preventDefault();
    setMenu(false);
    const i = projects.findIndex((p) => `#${p.slug}` === a.hash),
      far =
        i >= 0
          ? stop(i + 1)
          : a.hash === '#top'
            ? 0
            : $(a.hash).getBoundingClientRect().top +
              scrollY -
              (a.hash === '#about'
                ? h * 0.35
                : a.hash === '#cv'
                  ? Math.max(90, (h - $(a.hash).offsetHeight) / 2)
                  : a.hash === '#certificates'
                    ? 100
                    : 0);
    if (Math.abs(far - y) > h * 3) {
      y = far + Math.sign(y - far) * h * 0.8;
      scrollTo(0, (wrote = Math.round(y)));
    }
    go(far);
  }),
);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && root.classList.contains('menu-open')) {
    setMenu(false);
    button.focus();
  }
  if (overlay() || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  e.preventDefault();
  const s = e.key === 'ArrowDown' ? 1 : -1,
    near = Math.round(goal / step);
  go(near + s <= n && goal <= stop(n) + 2 ? stop(Math.max(near + s, 0)) : goal + s * h * 0.35);
});
function openCase(i: number) {
  const p = projects[i];
  $('h2', dialog).textContent = p.name;
  $('.what', dialog).textContent = p.text;
  $('.result', dialog).textContent = p.result;
  $('.status', dialog).textContent = p.status;
  $('.stack', dialog).textContent = p.stack.join(', ');
  const big = $<HTMLImageElement>('.zoom img', dialog),
    all = [p.image, ...(p.more ?? [])],
    thumbs = $('.thumbs', dialog);
  big.src = p.image;
  const say = (src: string, k: number) => p.alts?.[src] ?? `${p.name}, screen ${k + 1}`;
  big.alt = say(p.image, 0);
  thumbs.replaceChildren(
    ...(all.length < 2
      ? []
      : all.map((src, k) => {
          const b = document.createElement('button'),
            im = document.createElement('img');
          b.type = 'button';
          b.setAttribute('aria-label', `Show screen ${k + 1}`);
          b.setAttribute('aria-pressed', String(!k));
          im.src = src;
          im.alt = '';
          b.append(im);
          b.addEventListener('click', () => {
            big.src = src;
            big.alt = say(src, k);
            [...thumbs.children].forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
          });
          return b;
        })),
  );
  const links = $('.links', dialog);
  links.replaceChildren(
    ...p.links.map(([label, href]) => {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'button';
      a.textContent = label;
      return a;
    }),
  );
  dialog.showModal();
}
if (!still) footerDrop();
function footerDrop() {
  addEventListener('pointerdown', (e) => {
    if (root.matches('.sunk, .menu-open') && !(e.target as Element).closest('a, button'))
      gl?.front?.sea.drop(e.clientX / w, 1 - e.clientY / h);
  });
}
items.forEach(({ cover }, i) => {
  cover.addEventListener('focus', () => {
    if (cover.matches(':focus-visible')) go(stop(i + 1));
  });
  cover.addEventListener('click', () => {
    if (active !== i) return go(stop(i + 1));
    openCase(i);
  });
});
// The spheres in the metal scene open the project they show.
const hint = $('.hint'),
  over = { x: -1, y: -1 };
const under = (cx: number, cy: number) => gl?.front?.pick((cx / w) * 2 - 1, 1 - (cy / h) * 2) ?? -1;
addEventListener('pointermove', (e) => {
  over.x = e.pointerType === 'mouse' && !(e.target as Element).closest?.('a, button, dialog') ? e.clientX : -1;
  over.y = e.clientY;
});
function aim() {
  const i = over.x < 0 || overlay() ? -1 : under(over.x, over.y);
  if (gl?.front) {
    if (i !== gl.front.hover) {
      root.classList.toggle('pick', i >= 0);
      hint.classList.toggle('on', i >= 0);
      if (i >= 0) hint.textContent = `Open ${projects[i].name}`;
    }
    gl.front.hover = i;
  }
  if (i >= 0)
    hint.style.transform = `translate3d(${Math.min(over.x + 18, w - 190)}px,${Math.min(over.y + 18, h - 60)}px,0)`;
}
addEventListener('click', (e) => {
  if (overlay() || (e.target as Element).closest('a, button, dialog')) return;
  const i = under(e.clientX, e.clientY);
  if (i >= 0) openCase(i);
});
const proof = $<HTMLDialogElement>('#proof');
$$<HTMLButtonElement>('.sticker[data-cert]').forEach((b) =>
  b.addEventListener('click', () => {
    const im = $<HTMLImageElement>('img', proof);
    proof.classList.remove('wide');
    im.src = `/certificates/${b.dataset.cert}.webp`;
    im.alt = b.getAttribute('aria-label')!.replace(/^See /, '');
    proof.showModal();
  }),
);
$<HTMLButtonElement>('.zoom').addEventListener('click', (e) => {
  const from = $<HTMLImageElement>('img', e.currentTarget as HTMLElement),
    im = $<HTMLImageElement>('img', proof);
  im.src = from.src;
  im.alt = from.alt;
  proof.classList.add('wide');
  proof.showModal();
});
proof.addEventListener('click', () => proof.close());
$('#case-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
$<HTMLButtonElement>('#copy').addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLElement,
    s = $('span', b);
  try {
    await navigator.clipboard.writeText(b.dataset.mail!);
    s.textContent = 'Copied';
  } catch {
    s.textContent = b.dataset.mail!;
  }
  setTimeout(() => (s.textContent = 'Copy address'), 2000);
});

resize();
{
  const i = projects.findIndex((p) => `#${p.slug}` === location.hash);
  if (i >= 0) {
    y = goal = wrote = Math.round(stop(i + 1));
    scrollTo(0, y);
  }
}
requestAnimationFrame(frame);
// The later scenes get ready in turn while the visitor is still on the first one.
if (gl)
  (async () => {
    try {
      await new Promise((r) => setTimeout(r, still ? 0 : 250));
      const front = new Front($<HTMLCanvasElement>('#front'), make(await photos()), person.short, tubeText, small);
      front.resize(w, h, ratio());
      await front.warm();
      gl!.front = front;
      performance.mark('front-ready');
      await paint();
      const storm = await Storm.make(gl!.back, small);
      storm.drawText($$('[data-warp]'), w, scrollY);
      gl!.storm = storm;
      root.classList.add('gl');
      performance.mark('storm-ready');
      await paint();
      await front.warmMetal(); // last in the scroll, so last to be prepared
    } catch (e) {
      console.warn('Some 3D scenes are off:', e);
    }
  })();
