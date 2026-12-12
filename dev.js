#!/usr/bin/env node
// Local test server for the riddle.
//   npm start   (or: node dev.js)
//
// - Builds the site, then serves dist/ at http://localhost:3000
// - Rebuilds automatically whenever you save a file in src/ or riddle.config.json
// - Reads each file fully and closes it right away, so the build can always
//   replace files in dist/ (unlike `npx serve`, which can keep them locked on Windows)
//
// For testing only. Upload the dist/ folder to your real host.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const PORT = 3000;
const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf',
  '.woff2': 'font/woff2', '.woff': 'font/woff',
};

// --- what counts as a change -------------------------------------------------
// A fingerprint of every watched file's size and last-saved time.
// On Windows the file watcher also fires when files are merely READ (the build
// reads src/), so we only rebuild when this fingerprint actually changes.
const CONFIG = path.join(ROOT, 'riddle.config.json');
function fingerprint() {
  const parts = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else { const st = fs.statSync(full); parts.push(`${full}:${st.size}:${st.mtimeMs}`); }
    }
  };
  try {
    walk(path.join(ROOT, 'src'));
    const st = fs.statSync(CONFIG); parts.push(`${CONFIG}:${st.size}:${st.mtimeMs}`);
  } catch (_) { /* a file vanished mid-scan; the next check will catch up */ }
  return parts.join('|');
}
let lastFingerprint = '';

// --- clipboard ---------------------------------------------------------------
// Copies text using the system's own clipboard tool. Returns true if it worked.
function copyToClipboard(text) {
  const tools = { win32: ['clip'], darwin: ['pbcopy'], linux: ['wl-copy', 'xclip -selection clipboard'] }[process.platform] || [];
  for (const tool of tools) {
    const [cmd, ...args] = tool.split(' ');
    const r = spawnSync(cmd, args, { input: text });
    if (r.status === 0) return true;
  }
  return false;
}
const URL_TEXT = `http://localhost:${PORT}`;
let copied = false; // only copy on the first build, so later rebuilds don't overwrite your clipboard

// --- build -------------------------------------------------------------------
function build() {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'build.js'), '--debug'], { stdio: 'inherit' });
  lastFingerprint = fingerprint(); // anything the build itself touched is the new baseline
  if (result.status === 0) {
    const justCopied = !copied && (copied = copyToClipboard(URL_TEXT));
    console.log(`\nServing at ${URL_TEXT}${justCopied ? '  (link copied to clipboard)' : ''}  (Ctrl+C to stop)`);
    console.log(`Level list:  ${URL_TEXT}/debug\n`);
  } else console.log('\nBuild failed: fix the error above and save again.\n');
}

// --- server ------------------------------------------------------------------
// Prints one line per request, like `serve` did:  1:54:02 AM  GET /l/abc.html  200
function log(method, url, status) {
  const color = status >= 400 ? '\x1b[33m' : '\x1b[32m'; // yellow for errors, green for OK
  console.log(`${new Date().toLocaleTimeString()}  ${method} ${url}  ${color}${status}\x1b[0m`);
}

function send(res, status, file, method, url) {
  fs.readFile(file, (err, data) => {          // readFile opens, reads, and closes the file
    log(method, url, err ? 500 : status);
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Could not read file');
    }
    res.writeHead(status, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-store',              // always show the latest build
    });
    res.end(method === 'HEAD' ? undefined : data);
  });
}

// --- debug page: every level, its link and its answer -------------------------
// Built on request from .debug-levels.json, which build.js writes (outside dist/)
// when run with --debug. It never exists in dist/, so it can't be uploaded.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function debugPage() {
  let levels;
  try { levels = JSON.parse(fs.readFileSync(path.join(ROOT, '.debug-levels.json'), 'utf8')); }
  catch (_) { return '<p>No level list yet. Add the debug lines to build.js (see the notes in dev.js), then save a file to rebuild.</p>'; }
  const rows = levels.map((l) => `<tr><td>${esc(l.n)}</td><td><a href="/${esc(l.url)}">${esc(l.title)}</a></td>
    <td><code>${esc(l.file)}</code></td><td>${l.answers.map((a) => `<code>${esc(a)}</code>`).join(' | ') || '<em>(end)</em>'}</td></tr>`).join('');
  return `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Debug: levels</title>
  <style>body{margin:0;padding:24px 16px;background:#0d0f12;color:#d8dbe0;font:16px/1.5 system-ui,sans-serif}
  h1{font-size:20px;margin:0 0 4px}p{color:#7a808a;margin:0 0 16px}table{border-collapse:collapse;width:100%;max-width:900px}
  td,th{text-align:left;padding:8px 10px;border-bottom:1px solid #262a31;vertical-align:top}th{color:#7a808a;font-weight:normal;font-size:13px}
  a{color:#c9a24a}code{color:#9fd8ff;font-size:14px}</style>
  <h1>Debug: all levels</h1><p>Local testing only. This page never goes into dist/.</p>
  <table><tr><th>#</th><th>Level</th><th>File</th><th>Answer(s)</th></tr>${rows}</table>`;
}

http.createServer((req, res) => {
  if (req.url === '/debug' || req.url === '/debug/') {
    log(req.method, '/debug', 200);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(debugPage());
  }
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch (_) { res.writeHead(400); return res.end(); }

  // Map the URL onto dist/, refusing anything that tries to climb out of it
  let file = path.join(DIST, urlPath);
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }

  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, 'index.html');
    // Also accept addresses without ".html" (/l/abc means /l/abc.html). `npx serve`
    // redirected to those, and browsers remember its redirects.
    if (!path.extname(file) && !fs.existsSync(file)) file += '.html';
    fs.stat(file, (err2, st2) => {
      if (!err2 && st2.isFile()) return send(res, 200, file, req.method, urlPath);
      // Missing: real 404 status (game.js relies on it to spot wrong answers)
      const notFound = path.join(DIST, '404.html');
      if (fs.existsSync(notFound)) return send(res, 404, notFound, req.method, urlPath);
      log(req.method, urlPath, 404);
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    });
  });
}).listen(PORT, () => build());

// --- rebuild on save ---------------------------------------------------------
let timer;
function changed() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (fingerprint() === lastFingerprint) return; // only read, not edited: ignore
    console.log('\nChange detected, rebuilding...');
    build();
  }, 300);
}
fs.watch(path.join(ROOT, 'src'), { recursive: true }, changed);
fs.watch(CONFIG, changed);