import { access, readFile } from 'node:fs/promises';

const errors = [];
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const core = await readFile('js/core.js', 'utf8');
const index = await readFile('index.html', 'utf8');
const swAssets = await readFile('sw-assets.js', 'utf8');

if (!core.includes(`const APP_VERSION = '${pkg.version}'`)) errors.push('APP_VERSION does not match package.json.');
if (!swAssets.includes(`"version": "${pkg.version}"`)) errors.push('sw-assets.js is stale; run npm run sw:generate.');
if (!index.includes('styles-foundation.css')) errors.push('The foundation stylesheet is not loaded.');

const assetMatches = [...swAssets.matchAll(/"(\.\/[^"?]+)"/g)].map((match) => match[1]);
for (const asset of assetMatches) {
  if (asset === './') continue;
  try {
    await access(asset.slice(2));
  } catch {
    errors.push(`Missing service-worker asset: ${asset}`);
  }
}

for (const asset of [
  'img/bg/village-snow.webp',
  'img/bg/dark-room.webp',
  'img/bg/dark-room-wide.webp',
  'img/bg/room-christmas.webp',
  'img/bg/room-christmas-wide.webp',
  'img/game1.webp',
  'img/game2.webp',
  'img/couple.webp',
  'img/paper.webp',
]) {
  try {
    await access(asset);
  } catch {
    errors.push(`Missing optimized image: ${asset}; run npm run assets:optimize.`);
  }
}

for (const file of ['css/styles-foundation.css', 'css/styles.css']) {
  const css = await readFile(file, 'utf8');
  const markerCount = (css.match(/BẢNG MÀU/g) || []).length;
  if (markerCount > 1) errors.push(`${file} contains a duplicated stylesheet root.`);
}

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Project checks passed (${assetMatches.length} offline shell assets).`);
