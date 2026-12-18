import { copyFile, cp, readFile, writeFile } from 'node:fs/promises';

// Only the compiled API, public photos and package files go to Vercel.
const manifest = JSON.parse(await readFile('package.json', 'utf8'));
manifest.scripts = { start: 'node src/server.js' };
manifest.engines.node = '24.x';
await writeFile('dist/package.json', JSON.stringify(manifest, null, 2) + '\n');
await copyFile('package-lock.json', 'dist/package-lock.json');
await cp('public', 'dist/public', { recursive: true });
