// Camera director: a dev-only tool for authoring the story's six camera shots.
// Open the homepage with ?director (dev server only). Fly each beat in first person,
// set the lens (field of view, focus, blur), preview the whole move, and save to src/scene/shots.json.
import * as THREE from 'three';
import './director.css';

const BEAT_NAMES = ['Hero · set out', 'Dig', 'Wall', 'Pour', 'Fence', 'Glow'];
const DRAFT_KEY = 'jj-director-draft';
const RESUME_KEY = 'jj-director-resume';

export function startDirector({ yard, showBeat, setStoryProgress }) {
  const cam = yard.camera;
  let saved = structuredClone(yard.shots);
  let shots = structuredClone(saved);
  const draft = readDraft();
  let restoredDraft = false;
  if (draft && JSON.stringify(draft) !== JSON.stringify(saved)) { shots = draft; restoredDraft = true; }
  const resume = JSON.parse(sessionStorage.getItem(RESUME_KEY) || 'null');
  sessionStorage.removeItem(RESUME_KEY);

  const st = {
    beat: resume?.beat ?? 0,
    mode: 'fly', // fly | preview
    yaw: 0, pitch: 0,
    speed: 3,
    keys: new Set(),
    locked: false,
    playing: false,
    p: 0,
    lens: { fov: 36, focus: 10, aperture: 0, maxblur: 0.012 },
    showPage: resume?.showPage ?? true,
    dirty: new Set(),
  };
  shots.forEach((k, i) => { if (JSON.stringify(k) !== JSON.stringify(saved[i])) st.dirty.add(i); });

  // ---------- panel
  const el = document.createElement('aside');
  el.className = 'dir';
  el.setAttribute('aria-label', 'Camera director');
  el.innerHTML = `
    <header class="dir-head">
      <div><strong>Camera director</strong><span>Dev only · not in the live site</span></div>
      <button type="button" class="dir-icon" data-act="collapse" title="Hide panel (H)" aria-label="Hide panel">–</button>
    </header>
    <p class="dir-note" data-draft hidden>Restored unsaved changes from last time. <button type="button" data-act="discard">Discard</button></p>

    <section class="dir-sec">
      <h3>Beat</h3>
      <ol class="dir-beats">${BEAT_NAMES.map((n, i) => `<li><button type="button" data-beat="${i}"><kbd>${i + 1}</kbd><span>${n}</span><i data-dot></i></button></li>`).join('')}</ol>
    </section>

    <section class="dir-sec">
      <div class="dir-seg" role="radiogroup" aria-label="Mode">
        <button type="button" role="radio" data-mode="fly">Fly this shot</button>
        <button type="button" role="radio" data-mode="preview">Preview the move</button>
      </div>
      <div data-show="fly">
        <p class="dir-hint" data-lockhint>Click the view to fly. <kbd>Esc</kbd> lets go of the mouse.</p>
        <dl class="dir-read"><div><dt>Position</dt><dd data-out="pos"></dd></div><div><dt>Speed</dt><dd data-out="speed"></dd></div></dl>
        <div class="dir-row">
          <button type="button" class="dir-btn dir-btn--main" data-act="set">Set as this beat's shot <kbd>↵</kbd></button>
        </div>
        <div class="dir-row">
          <button type="button" class="dir-btn" data-act="goto">Back to saved framing</button>
          <button type="button" class="dir-btn" data-act="reset">Reset beat</button>
        </div>
      </div>
      <div data-show="preview" hidden>
        <label class="dir-field"><span>Story position <output data-out="p"></output></span>
          <input type="range" min="0" max="5" step="0.005" data-in="p" /></label>
        <div class="dir-row">
          <button type="button" class="dir-btn dir-btn--main" data-act="play">Play the move</button>
          <label class="dir-field dir-field--inline"><span>Length</span>
            <select data-in="dur"><option value="12">12 s</option><option value="20" selected>20 s</option><option value="35">35 s</option></select></label>
        </div>
      </div>
    </section>

    <section class="dir-sec">
      <h3>Lens</h3>
      <label class="dir-field"><span>Field of view <output data-out="fov"></output></span>
        <input type="range" min="15" max="80" step="0.5" data-in="fov" /></label>
      <label class="dir-check"><input type="checkbox" data-in="dof" /> <span>Depth of field (blur)</span></label>
      <div data-dof>
        <label class="dir-field"><span>Focus distance <output data-out="focus"></output></span>
          <input type="range" min="0" max="1" step="0.001" data-in="focus" /></label>
        <button type="button" class="dir-btn" data-act="pull">Focus on what's at the centre <kbd>F</kbd></button>
        <label class="dir-field"><span>Aperture <output data-out="aperture"></output></span>
          <input type="range" min="0.05" max="8" step="0.05" data-in="aperture" /></label>
        <label class="dir-field"><span>Max blur <output data-out="maxblur"></output></span>
          <input type="range" min="0.002" max="0.03" step="0.0005" data-in="maxblur" /></label>
      </div>
    </section>

    <section class="dir-sec">
      <label class="dir-check"><input type="checkbox" data-in="page" /> <span>Show the page text over the view</span></label>
      <label class="dir-check"><input type="checkbox" data-in="guides" /> <span>Show framing guides</span></label>
    </section>

    <section class="dir-sec dir-save">
      <button type="button" class="dir-btn dir-btn--save" data-act="save">Save shots to the site</button>
      <div class="dir-row">
        <button type="button" class="dir-btn" data-act="copy">Copy JSON</button>
        <button type="button" class="dir-btn" data-act="revert">Revert to saved</button>
      </div>
      <p class="dir-status" role="status" aria-live="polite"></p>
    </section>

    <details class="dir-keys"><summary>Keys</summary>
      <dl>
        <div><dt>W A S D</dt><dd>move</dd></div><div><dt>Mouse</dt><dd>look</dd></div>
        <div><dt>Space / E</dt><dd>up</dd></div><div><dt>Q / C</dt><dd>down</dd></div>
        <div><dt>Shift / Alt</dt><dd>faster / slower</dd></div><div><dt>Wheel</dt><dd>field of view</dd></div>
        <div><dt>F</dt><dd>focus on centre</dd></div><div><dt>Enter</dt><dd>set shot</dd></div>
        <div><dt>1–6</dt><dd>pick beat</dd></div><div><dt>P</dt><dd>play the move</dd></div>
        <div><dt>H</dt><dd>hide panel</dd></div><div><dt>Esc</dt><dd>release mouse</dd></div>
      </dl>
    </details>`;
  document.body.append(el);
  const guides = document.createElement('div');
  guides.className = 'dir-guides';
  guides.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  document.body.append(guides);
  const tab = document.createElement('button');
  tab.type = 'button'; tab.className = 'dir-tab'; tab.textContent = 'Camera director'; tab.hidden = true;
  document.body.append(tab);
  document.documentElement.classList.add('is-directing');

  const $ = (s) => el.querySelector(s);
  const $$ = (s) => [...el.querySelectorAll(s)];
  const input = (k) => $(`[data-in="${k}"]`);
  const out = (k) => $(`[data-out="${k}"]`);
  const status = $('.dir-status');
  if (restoredDraft) $('[data-draft]').hidden = false;

  // focus slider is logarithmic: 0.5 m .. 200 m
  const F0 = 0.5, F1 = 200;
  const focusToSlider = (f) => Math.log(f / F0) / Math.log(F1 / F0);
  const sliderToFocus = (v) => F0 * Math.pow(F1 / F0, v);

  // ---------- camera helpers
  const dir = new THREE.Vector3();
  function applyLook() { cam.quaternion.setFromEuler(new THREE.Euler(st.pitch, st.yaw, 0, 'YXZ')); }
  function lookFrom(pos, look) {
    cam.position.set(...pos);
    dir.set(...look).sub(cam.position).normalize();
    st.yaw = Math.atan2(-dir.x, -dir.z);
    st.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
    applyLook();
  }
  function lensFromShot(k) { st.lens = { fov: k.fov, focus: k.focus, aperture: k.aperture, maxblur: k.maxblur }; }
  function pushLens() { yard.setFreeLens(st.lens); }

  // ---------- state changes
  function selectBeat(i, { keepView = false } = {}) {
    st.beat = i;
    st.p = i;
    setStoryProgress(i);
    showBeat(i);
    if (!keepView) { lookFrom(shots[i].pos, shots[i].look); lensFromShot(shots[i]); }
    pushLens();
    render();
  }
  function setMode(m) {
    st.mode = m;
    st.playing = false;
    yard.setFree(m === 'fly');
    if (m === 'fly') { selectBeat(st.beat); }
    else { yard.setShots(shots); scrub(st.beat); }
    render();
  }
  function scrub(p) {
    st.p = p;
    setStoryProgress(p);
    if (st.mode === 'preview') showBeat(Math.round(p));
    render();
  }
  function setShot() {
    const look = cam.position.clone().add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(Math.max(4, st.lens.focus)));
    shots[st.beat] = {
      ...shots[st.beat],
      name: BEAT_NAMES[st.beat],
      pos: cam.position.toArray().map(round3),
      look: look.toArray().map(round3),
      fov: round3(st.lens.fov), focus: round3(st.lens.focus), aperture: round3(st.lens.aperture), maxblur: round3(st.lens.maxblur),
    };
    markDirty(st.beat);
    say(`${BEAT_NAMES[st.beat]}: shot set. Save when you're happy with all six.`);
  }
  function markDirty(i) {
    if (JSON.stringify(shots[i]) !== JSON.stringify(saved[i])) st.dirty.add(i); else st.dirty.delete(i);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(shots));
    yard.setShots(shots);
    if (st.mode === 'fly') yard.setFree(true);
    render();
  }
  function pullFocus() {
    const d = yard.pickDistance(0, 0);
    if (d == null) { say('Nothing solid at the centre to focus on.'); return; }
    st.lens.focus = round3(d);
    if (st.lens.aperture === 0) st.lens.aperture = 1.5;
    pushLens(); render();
    say(`Focus pulled to ${d.toFixed(1)} m.`);
  }
  async function save() {
    say('Saving…');
    try {
      const res = await fetch('/__director/shots', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: 1, shots }) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Save failed');
      localStorage.removeItem(DRAFT_KEY);
      sessionStorage.setItem(RESUME_KEY, JSON.stringify({ beat: st.beat, showPage: st.showPage }));
      saved = structuredClone(shots); st.dirty.clear(); render();
      say('Saved to src/scene/shots.json. The page reloads with your shots.');
    } catch (e) {
      say(`Couldn't save: ${e.message}. Is the dev server running? Copy JSON still works.`);
    }
  }
  function say(t) { status.textContent = t; }
  const round3 = (v) => Math.round(v * 1000) / 1000;

  // ---------- render panel state
  function render() {
    $$('[data-beat]').forEach((b) => {
      const i = Number(b.dataset.beat);
      b.setAttribute('aria-pressed', String(i === st.beat));
      b.querySelector('[data-dot]').hidden = !st.dirty.has(i);
    });
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === st.mode)));
    $$('[data-show]').forEach((s) => { s.hidden = s.dataset.show !== st.mode; });
    const L = st.mode === 'fly' ? st.lens : yard.lensAt(st.p);
    input('fov').value = L.fov; out('fov').textContent = `${(+L.fov).toFixed(1)}°`;
    input('dof').checked = L.aperture > 0;
    $('[data-dof]').classList.toggle('is-off', !(L.aperture > 0));
    input('focus').value = focusToSlider(L.focus); out('focus').textContent = `${(+L.focus).toFixed(2)} m`;
    input('aperture').value = Math.max(0.05, L.aperture); out('aperture').textContent = L.aperture > 0 ? (+L.aperture).toFixed(2) : 'off';
    input('maxblur').value = L.maxblur; out('maxblur').textContent = (+L.maxblur).toFixed(4);
    const lensLocked = st.mode !== 'fly';
    ['fov', 'dof', 'focus', 'aperture', 'maxblur'].forEach((k) => { input(k).disabled = lensLocked; });
    $('[data-act="pull"]').disabled = lensLocked;
    input('p').value = st.p; out('p').textContent = `${st.p.toFixed(2)} · ${BEAT_NAMES[Math.min(5, Math.round(st.p))]}`;
    $('[data-act="play"]').textContent = st.playing ? 'Pause' : 'Play the move';
    input('page').checked = st.showPage;
    document.documentElement.classList.toggle('dir-hide-page', !st.showPage);
    $('[data-act="save"]').disabled = st.dirty.size === 0;
    $('[data-act="save"]').textContent = st.dirty.size ? `Save ${st.dirty.size} changed shot${st.dirty.size > 1 ? 's' : ''} to the site` : 'All shots saved';
    $('[data-lockhint]').classList.toggle('is-live', st.locked);
    $('[data-lockhint]').textContent = st.locked ? 'Flying. Esc lets go of the mouse.' : 'Click the view to fly. Esc lets go of the mouse.';
  }
  function readout() {
    out('pos').textContent = cam.position.toArray().map((v) => v.toFixed(2)).join('  ');
    out('speed').textContent = `${st.speed.toFixed(1)} m/s`;
  }

  // ---------- events: panel
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.beat) { if (st.mode === 'preview') scrub(Number(b.dataset.beat)); else selectBeat(Number(b.dataset.beat)); }
    if (b.dataset.mode) setMode(b.dataset.mode);
    const act = b.dataset.act;
    if (act === 'set') setShot();
    if (act === 'goto') selectBeat(st.beat);
    if (act === 'reset') { shots[st.beat] = structuredClone(saved[st.beat]); markDirty(st.beat); selectBeat(st.beat); say('Beat reset to the saved shot.'); }
    if (act === 'pull') pullFocus();
    if (act === 'play') { st.playing = !st.playing; if (st.playing && st.p >= 4.999) st.p = 0; render(); }
    if (act === 'save') save();
    if (act === 'copy') navigator.clipboard.writeText(JSON.stringify({ version: 1, shots }, null, 2)).then(() => say('Shots JSON copied.'));
    if (act === 'revert' || act === 'discard') {
      shots = structuredClone(saved); st.dirty.clear(); localStorage.removeItem(DRAFT_KEY);
      $('[data-draft]').hidden = true; yard.setShots(shots);
      if (st.mode === 'fly') { yard.setFree(true); selectBeat(st.beat); } else scrub(st.p);
      say('Back to the saved shots.');
    }
    if (act === 'collapse') toggleCollapse(true);
  });
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.in;
    if (!k) return;
    if (k === 'p') { st.playing = false; scrub(Number(e.target.value)); return; }
    if (k === 'page') { st.showPage = e.target.checked; render(); return; }
    if (k === 'guides') { guides.classList.toggle('is-on', e.target.checked); return; }
    if (k === 'dur') return;
    if (k === 'fov') st.lens.fov = Number(e.target.value);
    if (k === 'dof') st.lens.aperture = e.target.checked ? (st.lens.aperture || 1.5) : 0;
    if (k === 'focus') st.lens.focus = round3(sliderToFocus(Number(e.target.value)));
    if (k === 'aperture') st.lens.aperture = Number(e.target.value);
    if (k === 'maxblur') st.lens.maxblur = Number(e.target.value);
    pushLens(); render();
  });
  tab.addEventListener('click', () => toggleCollapse(false));
  function toggleCollapse(hide) { el.hidden = hide; tab.hidden = !hide; }

  // ---------- events: fly
  const canvas = yard.renderer.domElement;
  // any click outside the panel starts flying, whatever page layer it lands on
  document.addEventListener('click', (e) => {
    if (st.mode !== 'fly' || st.locked) return;
    if (e.target.closest('.dir, .dir-tab')) return;
    e.preventDefault();
    const req = canvas.requestPointerLock();
    if (req?.catch) req.catch(() => say("The browser refused to lock the mouse. Click the view again."));
  });
  document.addEventListener('pointerlockchange', () => { st.locked = document.pointerLockElement === canvas; if (!st.locked) st.keys.clear(); render(); });
  document.addEventListener('mousemove', (e) => {
    if (!st.locked) return;
    st.yaw -= e.movementX * 0.0022;
    st.pitch = THREE.MathUtils.clamp(st.pitch - e.movementY * 0.0022, -1.45, 1.45);
    applyLook();
  });
  addEventListener('wheel', (e) => {
    if (!st.locked) return;
    e.preventDefault();
    st.lens.fov = THREE.MathUtils.clamp(st.lens.fov + Math.sign(e.deltaY) * 1, 15, 80);
    pushLens(); render();
  }, { passive: false });
  const typing = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    const k = e.key.toLowerCase();
    if (st.locked && ['w', 'a', 's', 'd', 'q', 'e', 'c', ' ', 'shift', 'alt'].includes(k)) { st.keys.add(k); e.preventDefault(); }
    if (k === 'alt') e.preventDefault();
    if (e.repeat) return;
    if (k >= '1' && k <= '6') { const i = Number(k) - 1; if (st.mode === 'preview') scrub(i); else selectBeat(i); }
    if (k === 'enter' && st.mode === 'fly') { e.preventDefault(); setShot(); }
    if (k === 'f' && st.mode === 'fly') pullFocus();
    if (k === 'p') { if (st.mode !== 'preview') setMode('preview'); st.playing = !st.playing; render(); }
    if (k === 'h') toggleCollapse(!el.hidden);
  });
  addEventListener('keyup', (e) => st.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => st.keys.clear());

  // ---------- loop
  let last = performance.now();
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st.mode === 'fly' && st.locked) {
      const K = st.keys;
      const mult = K.has('shift') ? 4 : K.has('alt') ? 0.25 : 1;
      fwd.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw));
      right.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw));
      const v = new THREE.Vector3();
      if (K.has('w')) v.add(fwd); if (K.has('s')) v.sub(fwd);
      if (K.has('d')) v.add(right); if (K.has('a')) v.sub(right);
      if (K.has(' ') || K.has('e')) v.add(up); if (K.has('q') || K.has('c')) v.sub(up);
      if (v.lengthSq()) cam.position.addScaledVector(v.normalize(), st.speed * mult * dt);
      cam.position.y = Math.max(0.15, cam.position.y);
    }
    if (st.mode === 'preview' && st.playing) {
      const dur = Number(input('dur').value);
      st.p = Math.min(5, st.p + (5 / dur) * dt);
      setStoryProgress(st.p);
      showBeat(Math.round(st.p));
      if (st.p >= 5) st.playing = false;
      render();
    }
    readout();
  }

  // ---------- go
  yard.ready.then(() => {
    setMode('fly');
    selectBeat(st.beat);
    requestAnimationFrame(tick);
    say(restoredDraft ? '' : 'Pick a beat, click the view, and fly.');
  });
}

function readDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    return Array.isArray(d) && d.length === 6 ? d : null;
  } catch { return null; }
}
