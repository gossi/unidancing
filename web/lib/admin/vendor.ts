/**
 * Vendors Sveltia CMS from node_modules into `public/admin` so both the dev
 * server and the static build serve the admin without a CDN. The committed
 * admin files (`index.html`, `config.yml`, the init scripts) reference the
 * emitted `sveltia/` and `locales/` trees, which stay out of git.
 *
 * Sveltia's npm build loads UI translations with dynamic
 * `import('../../locales/<x>.json')` from inside its chunks, which a browser
 * cannot do with bare JSON modules served as-is. Each locale is therefore
 * emitted as a tiny JS module and the import specifiers are rewritten to
 * `.js`.
 */
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)) + '/../..';
const require = createRequire(import.meta.url);
const npmDir = path.dirname(require.resolve('@sveltia/cms')); // .../@sveltia/cms/npm
const pkgDir = path.dirname(npmDir);
const localesDir = path.join(pkgDir, 'locales');

const adminDir = path.join(root, 'public', 'admin');
const sveltiaTarget = path.join(adminDir, 'sveltia');
const localesTarget = path.join(adminDir, 'locales');

export function vendorSveltiaAdmin(): void {
  rmSync(sveltiaTarget, { recursive: true, force: true });
  rmSync(localesTarget, { recursive: true, force: true });

  // the bundle + chunks + assets, without source maps
  cpSync(npmDir, sveltiaTarget, {
    recursive: true,
    filter: (src) => !src.endsWith('.map')
  });

  const rewrite = (file: string): boolean => {
    const source = readFileSync(file, 'utf8');
    const next = source.replaceAll(/(\.\.\/\.\.\/locales\/[\w-]+)\.json/g, '$1.js');

    if (next !== source) {
      writeFileSync(file, next);

      return true;
    }

    return false;
  };

  let rewritten = 0;

  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const child = path.join(dir, name);

      if (statSync(child).isDirectory()) {
        walk(child);
      } else if (name.endsWith('.js') && rewrite(child)) {
        rewritten += 1;
      }
    }
  };

  walk(sveltiaTarget);

  mkdirSync(localesTarget, { recursive: true });

  let locales = 0;

  for (const name of readdirSync(localesDir)) {
    if (!name.endsWith('.json')) {
      continue;
    }

    const locale = name.slice(0, -'.json'.length);
    const source = readFileSync(path.join(localesDir, name), 'utf8');

    writeFileSync(path.join(localesTarget, `${locale}.js`), `export default ${source};\n`);
    locales += 1;
  }

  console.log(
    `[sveltia-admin] vendored to ${sveltiaTarget} (locale imports rewritten in ${rewritten} files, ${locales} locales)`
  );
}
