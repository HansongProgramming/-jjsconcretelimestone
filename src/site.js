import '@fontsource/big-shoulders-display/700';
import '@fontsource/big-shoulders-display/800';
import '@fontsource/big-shoulders-display/900';
import '@fontsource/hanken-grotesk/400';
import '@fontsource/hanken-grotesk/500';
import '@fontsource/hanken-grotesk/600';
import '@fontsource/hanken-grotesk/700';
import './styles/base.css';

const EMAIL = 'john@jjsconcretelimestone.com.au';

export function initSite() {
  const head = document.querySelector('[data-head]');
  const toggle = head?.querySelector('.nav-toggle');

  // header turns solid once the page moves
  const solid = () => head?.classList.toggle('is-solid', scrollY > 24 || head.classList.contains('is-open'));
  addEventListener('scroll', solid, { passive: true });
  solid();

  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    head.classList.toggle('is-open', open);
    solid();
  });
  head?.querySelectorAll('.nav-list a').forEach((a) => a.addEventListener('click', () => {
    toggle?.setAttribute('aria-expanded', 'false');
    head.classList.remove('is-open');
    solid();
  }));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && head?.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
  });

  // mark the current page in the nav
  const here = location.pathname.replace(/index\.html$/, '');
  head?.querySelectorAll('.nav-list a').forEach((a) => {
    const p = new URL(a.href).pathname;
    if (p !== import.meta.env.BASE_URL && here.startsWith(p)) a.setAttribute('aria-current', 'page');
  });

  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  // mobile call bar steps aside when the quote panel is on screen
  const bar = document.querySelector('[data-callbar]');
  const quote = document.getElementById('quote');
  if (bar && quote) {
    new IntersectionObserver(([e]) => bar.classList.toggle('is-hidden', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(quote);
  }

  document.querySelectorAll('[data-quote-form]').forEach(initQuoteForm);
}

// Until a form endpoint exists, the quote form hands the details to the visitor's email app,
// addressed to John. It says so plainly after sending.
function initQuoteForm(form) {
  const fields = {
    name: { el: form.elements.name, ok: (v) => v.trim().length > 1 },
    phone: { el: form.elements.phone, ok: (v) => v.replace(/[^\d]/g, '').length >= 8 },
    email: { el: form.elements.email, ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
  };
  const status = form.querySelector('.form-status');
  const btn = form.querySelector('button[type=submit]');

  function check(key) {
    const f = fields[key];
    const valid = f.ok(f.el.value);
    const wrap = f.el.closest('.field');
    const err = wrap.querySelector('.field-error');
    wrap.toggleAttribute('data-invalid', !valid);
    f.el.setAttribute('aria-invalid', String(!valid));
    if (err) { err.hidden = valid; f.el.setAttribute('aria-describedby', valid ? '' : err.id); }
    return valid;
  }
  for (const key of Object.keys(fields)) {
    fields[key].el.addEventListener('blur', () => { if (fields[key].el.value) check(key); });
    fields[key].el.addEventListener('input', () => { if (fields[key].el.closest('.field').hasAttribute('data-invalid')) check(key); });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = Object.keys(fields).filter((k) => !check(k));
    if (bad.length) {
      status.textContent = 'A couple of details are missing. They’re marked above.';
      fields[bad[0]].el.focus();
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    const body = [
      `Name: ${d.name}`, `Phone: ${d.phone}`, `Email: ${d.email}`, '', d.message ? `The job:\n${d.message}` : '',
    ].join('\n');
    btn.setAttribute('aria-busy', 'true');
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Free quote request from ${d.name}`)}&body=${encodeURIComponent(body)}`;
    setTimeout(() => {
      btn.removeAttribute('aria-busy');
      status.textContent = 'Your email app should now be open with the details filled in. Hit send there. If nothing opened, call John on 0400 247 838.';
    }, 600);
  });
}
