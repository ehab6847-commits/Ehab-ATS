import fs from 'node:fs';

const now = Date.now();
let html = fs.readFileSync('index.html', 'utf8');

// Replace all cache busting versions with the fresh deployment timestamp
html = html.replace(/\?v=\d+/g, `?v=${now}`);

fs.writeFileSync('index.html', html);
fs.writeFileSync('public/index.html', html);

// Also stamp public/sw.js
if (fs.existsSync('public/sw.js')) {
  let sw = fs.readFileSync('public/sw.js', 'utf8');
  sw = sw.replace(/const CACHE_NAME = 'ehab-ats-v[^']*';/, `const CACHE_NAME = 'ehab-ats-v${now}';`);
  fs.writeFileSync('public/sw.js', sw);
}

console.log(`✅ Prepared public/ for Vercel deployment with fresh timestamp v=${now}`);

