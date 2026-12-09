import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initSite } from './site.js';
import './styles/home.css';

gsap.registerPlugin(ScrollTrigger);
initSite();

const root = document.documentElement;
const main = document.getElementById('main');
const story = document.querySelector('.story');
const canvas = document.getElementById('yard');
const poster = document.querySelector('[data-poster]');
const card = document.querySelector('.quote-card');
const beats = [...document.querySelectorAll('[data-beat]')];
const railLinks = [...document.querySelectorAll('[data-rail]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// string red by day, glow aqua by night
const RED = [224, 65, 46], AQUA = [127, 245, 210];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

let yard = null;
let progress = 0;
// dev only: /?director opens the camera director (src/director), which authors src/scene/shots.json
const directing = import.meta.env.DEV && new URLSearchParams(location.search).has('director');

// each stage builds while its beat rises from the lower edge to the upper third
const local = new Array(beats.length).fill(0);
beats.slice(1).forEach((beat, i) => {
  ScrollTrigger.create({
    trigger: beat,
    start: 'top 92%',
    end: 'top 30%',
    onUpdate: (st) => { local[i + 1] = st.progress; update(); },
  });
});

function setNight(p) {
  const night = Math.min(1, Math.max(0, (p - 4.45) / 0.5));
  root.style.setProperty('--night', night.toFixed(3));
  root.style.setProperty('--line', `rgb(${mix(RED, AQUA, night).join(' ')})`);
}

function update() {
  if (directing) return;
  progress = local.reduce((s, v) => s + v, 0);
  yard?.setProgress(progress);
  storyUI(progress);
}

function storyUI(p) {
  progress = p;
  setNight(progress);
  card.classList.toggle('is-tucked', progress > 0.18);
  railLinks.forEach((a) => {
    const n = Number(a.dataset.rail);
    const active = progress > n - 0.5 && progress <= n + 0.5;
    a.classList.toggle('is-active', active);
    a.classList.toggle('is-done', progress > n + 0.5);
    if (active) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
  });
}

// ---------- the string line: one continuous stroke from the hero, under every stage's exit,
// down the margin, to the underline of John's number. It runs out as you scroll.
const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.classList.add('stringline');
svg.setAttribute('aria-hidden', 'true');
const mk = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); return e; };
// two runs of one line: across the night scene and ink, then onto the bone quote panel
const runs = [['sl-track', 'sl-lit', 'sl-core'], ['sl-bone-track', 'sl-bone-lit', 'sl-bone-core']].map((cls) => {
  const [track, lit, core] = cls.map((c) => mk('path', c));
  svg.append(track, lit, core);
  return { track, lit, core, samples: [], total: 0 };
});
const nodes = mk('g');
svg.append(nodes);
main.prepend(svg);
let originY = 0;

function rounded(pts, R) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(nx - x, ny - y);
    const r = Math.min(R, l1 / 2, l2 / 2);
    d += ` L${x - ((x - px) / l1) * r},${y - ((y - py) / l1) * r} Q${x},${y} ${x + ((nx - x) / l2) * r},${y + ((ny - y) / l2) * r}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return d + ` L${lx},${ly}`;
}

function layoutLine() {
  const mr = main.getBoundingClientRect();
  const ox = mr.left + scrollX, oy = mr.top + scrollY;
  originY = oy;
  const rel = (el) => { const r = el.getBoundingClientRect(); return { l: r.left + scrollX - ox, t: r.top + scrollY - oy, r: r.right + scrollX - ox, b: r.bottom + scrollY - oy }; };
  const mobile = innerWidth <= 820;
  const contentL = rel(beats[1].querySelector('.beat-head')).l;
  const spine = Math.round(contentL - (mobile ? 18 : 30));
  const XR = Math.round(mobile ? mr.width - 14 : Math.min(contentL + 640, mr.width * 0.62));
  const hero = rel(document.querySelector('.beat--hero h1'));
  const exits = [...document.querySelectorAll('.beat .exit')].map(rel);
  const storyEnd = rel(story).b - 48;
  const phone = rel(document.querySelector('.quote-phone'));

  const pts = [[spine, hero.t + 8]];
  exits.forEach((e, i) => {
    const y = Math.round(e.b - 1);
    if (i % 2 === 0) pts.push([spine, y], [XR, y]); else pts.push([XR, y], [spine, y]);
  });
  if (exits.length % 2 === 1) pts.push([XR, storyEnd], [spine, storyEnd]);
  const py = Math.round(phone.b - 3);
  const panelTop = Math.round(rel(document.querySelector('.quote-panel-lg')).t);
  pts.push([spine, panelTop]);
  const bonePts = [[spine, panelTop], [spine, py], [Math.round(phone.r), py]];

  svg.setAttribute('width', Math.ceil(mr.width));
  svg.setAttribute('height', Math.ceil(main.scrollHeight));
  [pts, bonePts].forEach((p, k) => {
    const run = runs[k], d = rounded(p, mobile ? 16 : 26);
    for (const el of [run.track, run.lit, run.core]) el.setAttribute('d', d);
    run.total = run.lit.getTotalLength();
    run.samples = [];
    const N = k ? 120 : 900;
    for (let i = 0; i <= N; i++) { const L = (run.total * i) / N; run.samples.push([L, run.lit.getPointAtLength(L).y]); }
    for (const el of [run.lit, run.core]) el.style.strokeDasharray = `${run.total} ${run.total}`;
  });

  nodes.replaceChildren();
  // the line's two ends are pegged: square terminals, like peg tops seen from above
  const term = (x, y) => { const r = mk('rect', 'sl-term'); r.setAttribute('x', x - 5); r.setAttribute('y', y - 5); r.setAttribute('width', 10); r.setAttribute('height', 10); r.setAttribute('rx', 1.5); r.dataset.y = y; nodes.append(r); };
  const node = (x, y) => { const c = mk('circle', 'sl-node'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 4); c.dataset.y = y; nodes.append(c); };
  term(spine, hero.t + 8);
  exits.forEach((e, i) => node(i % 2 === 0 ? spine : XR, Math.round(e.b - 1)));
  term(Math.round(phone.r), py);
  drawLine();
}

function drawLine() {
  const y = scrollY + innerHeight * 0.74 - originY;
  for (const run of runs) {
    const { samples, total } = run;
    if (!samples.length) continue;
    let L = 0;
    if (reduced || samples[samples.length - 1][1] <= y) L = total;
    else if (samples[0][1] <= y) {
      let lo = 0, hi = samples.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (samples[m][1] <= y) lo = m; else hi = m - 1; }
      L = samples[lo][0];
    }
    for (const el of [run.lit, run.core]) el.style.strokeDashoffset = String(total - L);
  }
  for (const c of nodes.children) c.classList.toggle('sl-node--off', !reduced && Number(c.dataset.y) > y + 1);
}
addEventListener('scroll', drawLine, { passive: true });
const relayout = () => requestAnimationFrame(() => { layoutLine(); ScrollTrigger.refresh(); });
new ResizeObserver(relayout).observe(main);
document.fonts?.ready.then(relayout);

// ---------- boot the yard
async function boot() {
  const webgl = (() => {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  })();
  poster.style.backgroundImage = `url(${import.meta.env.BASE_URL}assets/posters/stage-0${matchMedia('(max-width: 820px)').matches ? '-m' : ''}.jpg)`;
  if (!webgl) { initPosterFallback(); return; }
  const { createYard } = await import('./scene/yard.js');
  yard = createYard(canvas, { reducedMotion: reduced, director: directing });
  if (directing) {
    ScrollTrigger.getAll().forEach((t) => t.disable());
    const { startDirector } = await import('./director/director.js');
    startDirector({
      yard,
      // the scene and the page chrome at a story position, without scrolling
      setStoryProgress: (p) => { yard.setProgress(p, true); storyUI(p); },
      // scroll the page text to where a reader would be at this beat
      showBeat: (i) => {
        const y = i === 0 ? 0 : beats[i].getBoundingClientRect().top + scrollY;
        window.scrollTo({ top: y, behavior: 'instant' });
        drawLine();
      },
    });
    yard.ready.then(() => story.classList.add('is-ready'));
    return;
  }
  update();
  // dev only: ?p=2.5 freezes the story at that moment for review captures
  const debugP = import.meta.env.DEV ? new URLSearchParams(location.search).get('p') : null;
  if (debugP !== null) {
    ScrollTrigger.getAll().forEach((t) => t.disable());
    progress = Number(debugP);
    yard.setProgress(progress, true);
    setNight(progress);
  }
  yard.ready.then(() => story.classList.add('is-ready')).catch((err) => {
    console.error(err);
    initPosterFallback();
  });
}

// no WebGL: the same story told with stills of each stage
function initPosterFallback() {
  const mobile = matchMedia('(max-width: 820px)').matches;
  let shown = -1;
  const show = () => {
    const i = Math.round(progress);
    if (i === shown) return;
    shown = i;
    poster.style.backgroundImage = `url(${import.meta.env.BASE_URL}assets/posters/stage-${i}${mobile ? '-m' : ''}.jpg)`;
  };
  ScrollTrigger.create({ trigger: '.beats', start: 'top top', end: 'bottom bottom', onUpdate: show });
  show();
}

update();
layoutLine();
boot();
