import type { Project } from '../../data/content';

// Abstract stand-in covers. They also colour the ribbons, so a real image dropped in later recolours everything.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawCover(canvas: HTMLCanvasElement, p: Project, index: number) {
  const w = (canvas.width = 1024),
    h = (canvas.height = 576),
    c = canvas.getContext('2d')!;
  const r = rng(index * 97 + 11),
    [ink, hot, soft, second, paper] = p.palette;
  c.fillStyle = ink;
  c.fillRect(0, 0, w, h);
  let x = 0;
  while (x < w) {
    const bw = 24 + r() * r() * 300,
      a = [hot, soft, second, paper, ink][Math.floor(r() * 5)],
      b = [ink, hot, second][Math.floor(r() * 3)];
    const g = c.createLinearGradient(x, r() * h * 0.4, x + bw * (r() - 0.3), h);
    g.addColorStop(0, a);
    g.addColorStop(0.35 + r() * 0.3, b);
    g.addColorStop(1, r() > 0.5 ? a : ink);
    c.fillStyle = g;
    c.fillRect(x, 0, bw + 1, h);
    x += bw;
  }
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = soft;
  c.beginPath();
  c.arc(w * (0.3 + r() * 0.4), h * 0.5, h * (0.28 + r() * 0.14), 0, 7);
  c.fill();
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = hot;
  c.beginPath();
  c.arc(w * (0.3 + r() * 0.4), h * (0.35 + r() * 0.3), h * 0.19, 0, 7);
  c.fill();
  for (let i = 0; i < 26; i++) {
    c.fillStyle = i % 3 ? ink : paper;
    c.fillRect(r() * w, 0, 1 + r() * 5, h);
  }
}
