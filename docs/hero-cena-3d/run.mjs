import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import { execFileSync } from 'child_process';
execFileSync('./node_modules/.bin/esbuild', ['scene.js', '--bundle', '--outfile=bundle.js', '--format=iife'], { stdio: 'inherit' });
const srv = http.createServer((q, r) => { const f = q.url === '/' ? null : '.' + q.url.split('?')[0]; if (!f) { r.setHeader('content-type', 'text/html'); return r.end('<body><script src="bundle.js"></script>'); } if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.setDefaultTimeout(0); p.on('console', m => console.log('>', m.text().slice(0, 400))); p.on('pageerror', e => console.log('ERR', e.message));
const jobs = process.argv.slice(2).map(a => a.split(':'));
for (const [w, W, H, s] of jobs) { await p.goto(`http://localhost:${srv.address().port}/`); const r = await p.evaluate(([w, W, H, s]) => window.renderScene(w, +W, +H, +s), [w, W, H, s]); console.log(w, JSON.stringify(r)); const u = await p.evaluate(() => window.out.toDataURL('image/png')); fs.writeFileSync(`out-${w}.png`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close(); srv.close();
