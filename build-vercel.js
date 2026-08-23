import fs from 'node:fs';

// Prepare public/ directory with full original SPA
fs.copyFileSync('index.html', 'public/index.html');
console.log('✅ Prepared public/ for Vercel deployment with full original ATS Resume Builder SPA.');
