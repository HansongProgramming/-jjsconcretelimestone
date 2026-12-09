import { defineConfig } from 'vite';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const services = (existsSync(resolve(root, 'services')) ? readdirSync(resolve(root, 'services')) : []).filter((d) => existsSync(resolve(root, 'services', d, 'index.html')));

// GitHub Pages serves this repo at https://<user>.github.io/-jjsconcretelimestone/, so the build
// lives under that path. Dev stays at '/'. Override with BASE_PATH (e.g. '/' for a custom domain).
const PAGES_BASE = process.env.BASE_PATH || '/-jjsconcretelimestone/';

// <!--@name--> pulls src/partials/name.html into a page; <!--@name key="value"--> fills {{key}}
function partials() {
  let base = '/';
  return {
    name: 'partials',
    configResolved(config) { base = config.base; },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        html = html.replace(/<!--@([a-z-]+)((?:\s+[a-z-]+="[^"]*")*)\s*-->/g, (_, name, attrs) => {
          let out = readFileSync(resolve(root, 'src/partials', `${name}.html`), 'utf8');
          for (const [, k, v] of attrs.matchAll(/([a-z-]+)="([^"]*)"/g)) out = out.replaceAll(`{{${k}}}`, v);
          return out.replace(/\{\{[a-z-]+\}\}/g, '');
        });
        // Vite prefixes the base onto scripts, styles and images, but not onto page links
        if (base !== '/') html = html.replace(/(<a\b[^>]*?\shref=")\/(?!\/)/g, `$1${base}`);
        return html;
      },
    },
  };
}

// dev only: the camera director (open /?director) saves its shots here, into src/scene/shots.json
function directorSave() {
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(num);
  return {
    name: 'director-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__director/shots', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 64e3) req.destroy(); });
        req.on('end', () => {
          res.setHeader('content-type', 'application/json');
          try {
            const data = JSON.parse(body);
            const ok = Array.isArray(data.shots) && data.shots.length === 6 && data.shots.every((k) =>
              vec3(k.pos) && vec3(k.look) && num(k.fov) && k.fov >= 10 && k.fov <= 100 &&
              num(k.focus) && k.focus > 0 && num(k.aperture) && k.aperture >= 0 && num(k.maxblur) && k.maxblur >= 0);
            if (!ok) throw new Error('Expected 6 shots, each with pos, look, fov, focus, aperture and maxblur.');
            const r = (v) => Math.round(v * 1000) / 1000;
            const clean = {
              version: 1,
              shots: data.shots.map((k, i) => ({
                beat: i, name: String(k.name || `Beat ${i}`).slice(0, 40),
                pos: k.pos.map(r), look: k.look.map(r), fov: r(k.fov), focus: r(k.focus), aperture: r(k.aperture), maxblur: r(k.maxblur),
              })),
            };
            const lines = clean.shots.map((k) => '    ' + JSON.stringify(k).replace(/,"/g, ', "').replace(/":/g, '": '));
            const json = ['{', '  "version": 1,', '  "shots": [', lines.join(',\n'), '  ]', '}', ''].join('\n');
            writeFileSync(resolve(root, 'src/scene/shots.json'), json);
            res.end(JSON.stringify({ ok: true }));
          } catch (e) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: e.message }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [partials(), directorSave()],
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        projects: resolve(root, 'projects/index.html'),
        contact: resolve(root, 'contact/index.html'),
        ...Object.fromEntries(services.map((s) => [`service-${s}`, resolve(root, 'services', s, 'index.html')])),
      },
    },
  },
}));
