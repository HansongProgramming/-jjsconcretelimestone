import { initSite } from './site.js';
import './styles/home.css';
import './styles/page.css';

initSite();

// service pages: the example yard, held at this service's stage of the job
const canvas = document.querySelector('[data-yard]');
if (canvas) {
  const hero = canvas.closest('.svc-hero');
  const webgl = (() => {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  })();
  if (webgl) {
    import('./scene/yard.js').then(({ createYard }) => {
      const yard = createYard(canvas, { stage: Number(canvas.dataset.stage) });
      yard.ready.then(() => hero.classList.add('is-ready')).catch((e) => console.error(e));
    });
  }
}
