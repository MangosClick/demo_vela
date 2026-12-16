// Builds the site into dist/ from content/*.json + src/views. Run: npm run build
// Content is validated first (tools/validate.mjs). Pages are written to a temporary folder; only when
// everything succeeded does it replace dist/ (the old dist/ is moved aside first and restored on any
// failure). Invalid content or a rendering problem stops the build with a readable message.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, validateContent } from './validate.mjs';
import { pageUrl, renderPages } from './pages.mjs';

/** Files and folders served as they are. */
const STATIC = ['assets', 'css', 'js', 'favicon.ico'];
const RETRY = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 };

export class ContentError extends Error {
  constructor(errors) {
    super(`Content is not valid. Fix these problems:\n- ${errors.join('\n- ')}`);
    this.name = 'ContentError';
    this.errors = errors;
  }
}

export class BuildError extends Error {
  constructor(cause) {
    super(`The site could not be built from this content: ${cause?.message ?? cause}`, { cause });
    this.name = 'BuildError';
  }
}

const isInside = (child, parent) => child === parent || child.startsWith(parent + sep);

/** The output folder is deleted and replaced, so it must never be (or contain) the project or content. */
export function assertSafeOutDir({ outDir, root, contentDir }) {
  const out = resolve(outDir);
  const projectRoot = resolve(root);
  const content = resolve(contentDir);
  const insideProject = isInside(out, projectRoot);
  const projectDistFolder = dirname(out) === projectRoot && basename(out).startsWith('dist');
  if (isInside(projectRoot, out) || isInside(content, out) || isInside(out, content) || (insideProject && !projectDistFolder)) {
    throw new Error(`${outDir} is not a safe output folder (it would overwrite the project or its content).`);
  }
}

const sitemap = (siteUrl, paths) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${pageUrl(siteUrl, p)}</loc></url>`)
    .join('\n')}\n</urlset>\n`;

const robots = (siteUrl) => `User-agent: *\nAllow: /\n\nSitemap: ${pageUrl(siteUrl, 'sitemap.xml')}\n`;

function writeStage(stage, pages, root, siteUrl) {
  const stageRoot = resolve(stage);
  for (const { path, html } of pages) {
    const out = resolve(stageRoot, path);
    if (!isInside(out, stageRoot) || out === stageRoot) throw new Error(`Page path escapes the output folder: ${path}`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html);
  }
  for (const item of STATIC) {
    if (existsSync(join(root, item))) cpSync(join(root, item), join(stage, item), { recursive: true });
  }
  writeFileSync(join(stage, 'sitemap.xml'), sitemap(siteUrl, pages.map((p) => p.path)));
  writeFileSync(join(stage, 'robots.txt'), robots(siteUrl));
}

/** Put the finished stage in place; on any failure the previous output comes back. */
function swapInto(stage, outDir) {
  const old = `${outDir}.old-${randomBytes(4).toString('hex')}`;
  const hadOld = existsSync(outDir);
  if (hadOld) renameSync(outDir, old);
  try {
    renameSync(stage, outDir);
  } catch (error) {
    if (hadOld) renameSync(old, outDir);
    throw error;
  }
  if (hadOld) rmSync(old, RETRY);
}

export async function buildSite({ root = ROOT, contentDir = join(root, 'content'), outDir = join(root, 'dist') } = {}) {
  assertSafeOutDir({ outDir, root, contentDir });
  const result = validateContent({ root, contentDir });
  if (!result.ok) throw new ContentError(result.errors);
  const { site } = JSON.parse(readFileSync(join(root, 'cms.config.json'), 'utf8'));

  const stage = `${outDir}.tmp-${randomBytes(4).toString('hex')}`;
  try {
    const pages = renderPages(result.content, { siteUrl: site.url });
    mkdirSync(stage, { recursive: true });
    writeStage(stage, pages, root, site.url);
    swapInto(stage, outDir);
    return { pages: pages.map((p) => p.path), outDir };
  } catch (error) {
    rmSync(stage, RETRY);
    throw new BuildError(error);
  }
}

/** Only `--content <dir>` and `--out <dir>` are accepted; anything else is an error. */
function parseArgs(argv) {
  const options = {};
  const names = { '--content': 'contentDir', '--out': 'outDir' };
  for (let i = 0; i < argv.length; i += 2) {
    const name = names[argv[i]];
    const value = argv[i + 1];
    if (!name || value === undefined || value.startsWith('--')) {
      throw new Error(`Unknown or incomplete option "${argv[i]}". Use --content <dir> and --out <dir>.`);
    }
    options[name] = value;
  }
  return options;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  Promise.resolve()
    .then(() => buildSite(parseArgs(process.argv.slice(2))))
    .then(
      ({ pages, outDir }) => console.log(`Built ${pages.length} pages into ${relative(process.cwd(), outDir) || '.'}`),
      (error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
      },
    );
}
