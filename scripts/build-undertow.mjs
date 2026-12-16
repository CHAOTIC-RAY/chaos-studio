import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import buildAtlas from '../frontend/undertow/atlas.cjs';

// Keep the heavy media separate so repeat visits can use cached video and fonts.
export async function buildUndertow(publicDir, distDir) {
  const source = join(publicDir, '..', 'undertow');
  const media = join(publicDir, 'studio', 'media');
  const read = name => readFileSync(join(source, name), 'utf8');
  const masks = await buildAtlas(join(publicDir, 'assets', 'motifs'), 24, join(media, 'logo.svg'));
  const lettering = [...readFileSync(join(media, 'studio.svg'), 'utf8')
    .matchAll(/cx="(\d+)" cy="(\d+)"/g)].map(m => [+m[1], +m[2]]);
  const files = ['print', 'data', 'base', 'wave', 'motion', 'intro', 'packages', 'cms'];
  const bundle = [
    '(() => {',
    'const masks64 = ' + JSON.stringify(masks.toString('base64')) + ';',
    'const lettering = ' + JSON.stringify(lettering) + ';',
    ...files.map(name => read(name + '.js')),
    '})();'
  ].join('\n');
  writeFileSync(join(distDir, 'studio', 'site.js'), bundle);
}
