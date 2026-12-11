import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const cli = fileURLToPath(
  new URL('../node_modules/vinext/dist/cli.js', import.meta.url),
);
const result = spawnSync(process.execPath, [cli, 'build'], {
  cwd: projectRoot,
  stdio: 'inherit',
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
if (!existsSync(new URL('../dist/client/index.html', import.meta.url))) {
  throw new Error(
    'The build is missing dist/client/index.html; refusing to deploy an empty site.',
  );
}
// Fail the build if the page or its scripts are missing, so Vercel never publishes an empty site.
const output = new URL('../dist/client/', import.meta.url);
const html = readFileSync(new URL('index.html', output), 'utf8');
if (!html.includes('Chance has') || !html.includes('<script')) {
  throw new Error(
    'The build is missing the application or its client entry.',
  );
}
const assets = new Set(
  [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter(
      (url) => url.startsWith('/') && !url.startsWith('//') && url !== '/',
    ),
);
for (const asset of assets) {
  if (!existsSync(new URL(asset.slice(1).split(/[?#]/)[0], output))) {
    throw new Error('Missing exported asset: ' + asset);
  }
}
console.log(
  'Build verified: index.html and ' + assets.size + ' entry assets.',
);
