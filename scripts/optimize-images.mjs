import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const images = [
  'img/bg/dark-room.png',
  'img/bg/dark-room-wide.png',
  'img/bg/room-christmas.png',
  'img/bg/room-christmas-wide.png',
  'img/game1.png',
  'img/game2.png',
  'img/couple.png',
  'img/paper.png',
];

for (const source of images) {
  await access(source);
  const output = source.replace(/\.png$/i, '.webp');
  await sharp(source).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(output);
  const before = (await stat(source)).size;
  const after = (await stat(output)).size;
  console.log(`${path.basename(source)}: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
}
