// Builds the site into dist/ from content/*.json + src/views. Run: npm run build
// Content is validated first (tools/validate.mjs). Pages are written to a temporary folder and checked
// (every local image, script and link must exist); only when everything succeeded does it replace dist/
// (the old dist/ is moved aside first and restored on any failure). Problems stop the build with a
// readable message: ContentError (invalid content), BuildError (pages cannot be made from this content),
// ConfigError (cms.config.json), OutputError (the output folder cannot be written).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, validateContent } from './validate.mjs';
import { pageUrl, renderPages } from './pages.mjs';

/** Files and folders served as they are; each one must exist. */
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

export class ConfigError extends Error {
  constructor(message, cause) {
    super(message, { cause });
    this.name = 'ConfigError';
  }
}

export class OutputError extends Error {
  constructor(outDir, cause) {
    super(`The site could not be written to ${outDir}: ${cause?.message ?? cause}`, { cause });
    this.name = 'OutputError';
  }
}

/** Windows and (by default) macOS paths are case-insensitive: compare them in one case there. */
const CASE_INSENSITIVE = process.platform === 'win32' || process.platform === 'darwin';
const comparable = CASE_INSENSITIVE ? (p) => p.toLowerCase() : (p) => p;
const isInside = (child, parent) => {
  const [c, p] = [comparable(child), comparable(parent)];
  return c === p || c.startsWith(p + sep);
};
const isDistName = (dir) => comparable(basename(dir)) === 'dist';
const isMissingOrEmpty = (dir) => !existsSync(dir) || (statSync(dir).isDirectory() && readdirSync(dir).length === 0);

/**
 * The output folder is deleted and replaced, so it must never be (or contain) the project or content.
 * It must be named exactly "dist" or be missing or empty (so `--out ../other-project` or a
 * `dist-backup` folder is never wiped); inside the project it must also sit at the top.
 */
export function assertSafeOutDir({ outDir, root, contentDir }) {
  const out = resolve(outDir);
  const projectRoot = resolve(root);
  const content = resolve(contentDir);
  const insideProject = isInside(out, projectRoot);
  const atProjectTop = comparable(dirname(out)) === comparable(projectRoot);
  const unsafe =
    isInside(projectRoot, out) ||
    isInside(content, out) ||
    isInside(out, content) ||
    (insideProject && !atProjectTop) ||
    (!isDistName(out) && !isMissingOrEmpty(out));
  if (unsafe) {
    throw new Error(`${outDir} is not a safe output folder (it would overwrite the project, its content or another folder).`);
  }
}

const HOST = '[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+';
const SITE_URL = new RegExp(`^https://${HOST}(?::(\\d{1,5}))?/?$`);

/** cms.config.json's site.url as a bare https origin ("https://host[:port]"); throws ConfigError otherwise. */
export function parseSiteUrl(value) {
  const match = typeof value === 'string' ? SITE_URL.exec(value) : null;
  const port = match?.[1] === undefined ? 443 : Number(match[1]);
  if (!match || port < 1 || port > 65535) {
    throw new ConfigError(
      `cms.config.json › site.url must be the site's https address, like https://example.com (found ${JSON.stringify(value) ?? 'nothing'}).`,
    );
  }
  return value.replace(/\/$/, '');
}

function readSiteUrl(root) {
  let config;
  try {
    config = JSON.parse(readFileSync(join(root, 'cms.config.json'), 'utf8'));
  } catch (error) {
    throw new ConfigError(`cms.config.json could not be read: ${error.message}`, error);
  }
  return parseSiteUrl(config?.site?.url);
}

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const sitemap = (siteUrl, paths) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${xml(pageUrl(siteUrl, p))}</loc></url>`)
    .join('\n')}\n</urlset>\n`;

const robots = (siteUrl) => `User-agent: *\nAllow: /\n\nSitemap: ${pageUrl(siteUrl, 'sitemap.xml')}\n`;

function render(content, siteUrl, root) {
  try {
    const missing = STATIC.filter((item) => !existsSync(join(root, item)));
    if (missing.length > 0) throw new Error(`the project is missing ${missing.join(', ')}`);
    return renderPages(content, { siteUrl });
  } catch (error) {
    throw new BuildError(error);
  }
}

function writeStage(stage, pages, root, siteUrl, outDir) {
  const stageRoot = resolve(stage);
  const targets = pages.map(({ path, html }) => {
    const out = resolve(stageRoot, path);
    if (!isInside(out, stageRoot) || out === stageRoot) throw new BuildError(new Error(`page path escapes the output folder: ${path}`));
    return { out, html };
  });
  try {
    mkdirSync(stage, { recursive: true });
    for (const { out, html } of targets) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, html);
    }
    for (const item of STATIC) cpSync(join(root, item), join(stage, item), { recursive: true });
    writeFileSync(join(stage, 'sitemap.xml'), sitemap(siteUrl, pages.map((p) => p.path)));
    writeFileSync(join(stage, 'robots.txt'), robots(siteUrl));
  } catch (error) {
    throw new OutputError(outDir, error);
  }
}

/** Local src/href values ("/assets/…", "/terms/"); external, protocol-relative and mail links are skipped.
 * Only double-quoted src/href are read: the templates use no srcset, url() or single quotes; extend this
 * if they ever do. */
const LOCAL_REF = /\s(?:src|href)="(\/(?!\/)[^"#?]*)/g;

function decodeRef(ref) {
  const unescaped = ref.replace(/&amp;/g, '&');
  try {
    return decodeURIComponent(unescaped);
  } catch {
    return unescaped;
  }
}

/** Exists with exactly this spelling: the live host is case-sensitive even when this computer is not. */
function existsExactly(stageRoot, path) {
  if (!existsSync(path)) return false;
  const parts = relative(stageRoot, path).split(sep).filter(Boolean);
  let dir = stageRoot;
  for (const part of parts) {
    if (!readdirSync(dir).includes(part)) return false;
    dir = join(dir, part);
  }
  return true;
}

function refExists(stageRoot, ref) {
  const target = resolve(stageRoot, `.${decodeRef(ref)}`);
  if (!isInside(target, stageRoot)) return false;
  if (existsExactly(stageRoot, target) && statSync(target).isFile()) return true;
  return existsExactly(stageRoot, join(target, 'index.html'));
}

/** "src (on page)" for every local reference in the pages that the staged site does not contain. */
function missingReferences(stage, pages) {
  const stageRoot = resolve(stage);
  const missing = pages.flatMap(({ path, html }) =>
    [...html.matchAll(LOCAL_REF)].filter(([, ref]) => !refExists(stageRoot, ref)).map(([, ref]) => `${ref} (on ${path})`),
  );
  return [...new Set(missing)];
}

/** Removes a folder; returns the error instead of throwing, so clean-up never hides the real problem. */
export function removeQuietly(path, remove = (p) => rmSync(p, RETRY)) {
  try {
    remove(path);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

const warnOnConsole = (message) => console.warn(message);

/**
 * Put the finished stage in place; on any failure the previous output comes back. Once the new output
 * is in place, a previous output that cannot be deleted (e.g. locked on Windows) is only a warning.
 */
export function swapInto(stage, outDir, { remove, warn = warnOnConsole, rename = renameSync } = {}) {
  const old = `${outDir}.old-${randomBytes(4).toString('hex')}`;
  const hadOld = existsSync(outDir);
  try {
    if (hadOld) rename(outDir, old);
  } catch (error) {
    throw new OutputError(outDir, error);
  }
  try {
    rename(stage, outDir);
  } catch (error) {
    if (!hadOld) throw new OutputError(outDir, error);
    try {
      rename(old, outDir);
    } catch (restoreError) {
      const both = new Error(`${error.message}; putting the previous output back failed too (${restoreError.message}), it is in ${old}`, { cause: error });
      throw new OutputError(outDir, both);
    }
    throw new OutputError(outDir, error);
  }
  const problem = hadOld ? removeQuietly(old, remove) : undefined;
  if (problem) {
    warn(`The new site is in place, but the previous output ${old} could not be removed (${problem.code ?? problem.message}). Delete it by hand.`);
  }
}

/** `swap` is replaceable only so tests can simulate a locked output folder. */
export async function buildSite({ root = ROOT, contentDir = join(root, 'content'), outDir = join(root, 'dist'), swap = swapInto } = {}) {
  assertSafeOutDir({ outDir, root, contentDir });
  const result = validateContent({ root, contentDir });
  if (!result.ok) throw new ContentError(result.errors);
  const siteUrl = readSiteUrl(root);
  const pages = render(result.content, siteUrl, root);

  const stage = `${outDir}.tmp-${randomBytes(4).toString('hex')}`;
  try {
    writeStage(stage, pages, root, siteUrl, outDir);
    const missing = missingReferences(stage, pages);
    if (missing.length > 0) throw new BuildError(new Error(`these files do not exist: ${missing.join(', ')}`));
    swap(stage, outDir);
  } catch (error) {
    const problem = removeQuietly(stage);
    if (problem) warnOnConsole(`The temporary folder ${stage} could not be removed (${problem.code ?? problem.message}).`);
    throw error;
  }
  return { pages: pages.map((p) => p.path), outDir };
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
