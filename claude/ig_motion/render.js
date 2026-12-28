// node render.js <страница.html> <выход.mp4> [--fps 30] [--audio файл.wav] [--stills 1.5,3,... папка] [--workers 4]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const [page, outp, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].slice(2)] = rest[i + 1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const f = path.join(__dirname, path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(__dirname) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => { console.error(e); process.exitCode = 1; }); p.on('console', m => m.type() === 'error' && console.error(m.text()));
    await p.goto(`http://127.0.0.1:${srv.address().port}/${page}`); await p.waitForFunction(() => window.ready); await p.evaluate(() => window.ready); return p;
  };
  const shot = (p, t) => p.evaluate(t => { window.seek(t); return document.getElementById('c').toDataURL('image/jpeg', .95).split(',')[1]; }, t).then(s => Buffer.from(s, 'base64'));
  if (opt.stills) {
    fs.mkdirSync(outp, { recursive: true }); const p = await open();
    for (const t of opt.stills.split(',')) fs.writeFileSync(path.join(outp, `${t.padStart(5, '0')}.jpg`), await shot(p, +t));
  } else {
    const fps = +(opt.fps || 30), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ig-')), n = +(opt.workers || 4), pages = await Promise.all([...Array(n)].map(open));
    const total = Math.round(await pages[0].evaluate(() => window.DURATION) * fps); let next = 0;
    await Promise.all(pages.map(async p => { while (next < total) { const i = next++; fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), await shot(p, i / fps)); } }));
    const a = opt.audio ? ['-i', opt.audio, '-c:a', 'aac', '-b:a', '160k', '-shortest'] : [];
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%05d.jpg'), ...a, '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-maxrate', '7M', '-bufsize', '14M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', outp], { stdio: 'inherit' });
    fs.rmSync(dir, { recursive: true }); if (r.status) process.exitCode = 1; else console.log(outp, total, 'кадров');
  }
  await b.close(); srv.close();
});
