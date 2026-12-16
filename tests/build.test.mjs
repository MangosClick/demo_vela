// Build from content: validation first, then pages, static files, sitemap and robots (run: npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertSafeOutDir, buildSite, ContentError } from '../tools/build.mjs';
import { validateContent } from '../tools/validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = [
  'index.html', 'terms/index.html', 'privacy/index.html',
  ...JSON.parse(readFileSync(join(ROOT, 'content/services.json'), 'utf8')).map((s) => `services/${s.slug}/index.html`),
];

/** A temp copy of content/ that a test may break on purpose. */
function contentCopy(mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'vela-content-'));
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  if (mutate) mutate(dir);
  return dir;
}
const editJson = (dir, file, change) => {
  const path = join(dir, file);
  writeFileSync(path, JSON.stringify(change(JSON.parse(readFileSync(path, 'utf8')))));
};

test('the real content passes validation', () => {
  const result = validateContent({ root: ROOT });
  assert.deepEqual(result.ok ? [] : result.errors, []);
});

test('builds every page, static files, sitemap and robots into the output folder', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  await buildSite({ outDir });
  for (const page of PAGES) assert.ok(existsSync(join(outDir, page)), `missing ${page}`);
  for (const file of ['favicon.ico', 'assets/img/hero.jpg', 'css/base.css', 'js/core.js', 'robots.txt']) {
    assert.ok(existsSync(join(outDir, file)), `missing ${file}`);
  }
  const sitemap = readFileSync(join(outDir, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, PAGES.length);
  assert.match(sitemap, /<loc>https:\/\/demovela\.vercel\.app\/services\/veneers\/<\/loc>/);
  assert.match(readFileSync(join(outDir, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/demovela\.vercel\.app\/sitemap\.xml/);
});

test('page titles and descriptions come from the content', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    list[1].seo = { title: 'Porcelain veneers | Vela Dental', description: 'New description.' };
    return list;
  }));
  await buildSite({ contentDir, outDir });
  const html = readFileSync(join(outDir, 'services/veneers/index.html'), 'utf8');
  assert.match(html, /<title>Porcelain veneers \| Vela Dental<\/title>/);
  assert.match(html, /<meta name="description" content="New description\.">/);
});

test('a phone change updates both the text and the call link', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const contentDir = contentCopy((dir) => editJson(dir, 'site.json', (site) => ({ ...site, phone: '+1 (555) 000-1234' })));
  await buildSite({ contentDir, outDir });
  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  assert.match(html, /href="tel:\+15550001234"/);
  assert.match(html, /\+1 \(555\) 000-1234/);
});

test('content values are escaped in text and attributes', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const contentDir = contentCopy((dir) => editJson(dir, 'site.json', (site) => {
    site.nav[0].label = 'About "us" <b>';
    site.address = '88 Harbor Row <script>alert(1)</script>';
    return site;
  }));
  await buildSite({ contentDir, outDir });
  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('About &quot;us&quot; &lt;b&gt;'));
});

test('invalid content stops the build with readable errors and leaves the old output untouched', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  mkdirSync(outDir);
  writeFileSync(join(outDir, 'index.html'), 'previous build');
  const contentDir = contentCopy((dir) => {
    editJson(dir, 'site.json', (site) => ({ ...site, brand: '' }));
    editJson(dir, 'services.json', (list) => { list[1].aboutLead = 'Crowns'; return list; });
  });
  await assert.rejects(buildSite({ contentDir, outDir }), (error) => {
    assert.ok(error instanceof ContentError);
    assert.match(error.message, /content\/site\.json › brand/);
    assert.match(error.message, /content\/services\.json › veneers › aboutLead/);
    return true;
  });
  assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), 'previous build');
  assert.deepEqual(readdirSync(dirname(outDir)), ['dist']);
});

test('the CLI exits with code 1 and lists problems when content is invalid', () => {
  const contentDir = contentCopy((dir) => editJson(dir, 'site.json', (site) => ({ ...site, email: 'not-an-email' })));
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const run = spawnSync(process.execPath, [join(ROOT, 'tools/build.mjs'), '--content', contentDir, '--out', outDir], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /content\/site\.json › email/);
  assert.ok(!existsSync(outDir));
});

test('a missing list is a readable content error, not a crash', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    delete list[0].stages;
    return list;
  }));
  await assert.rejects(buildSite({ contentDir, outDir }), (error) => {
    assert.ok(error instanceof ContentError);
    assert.match(error.message, /content\/services\.json › aesthetic-dentistry › stages: is required/);
    return true;
  });
});

test('a page that cannot be rendered fails readably and keeps the previous output', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  mkdirSync(outDir);
  writeFileSync(join(outDir, 'index.html'), 'previous build');
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    list[1].noteTops = [123]; // layout-only data the CMS does not validate
    return list;
  }));
  await assert.rejects(buildSite({ contentDir, outDir }), (error) => {
    assert.equal(error.name, 'BuildError');
    assert.match(error.message, /could not be built/i);
    return true;
  });
  assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), 'previous build');
  assert.deepEqual(readdirSync(dirname(outDir)), ['dist']);
});

test('a successful build leaves no temporary or old folders behind', async () => {
  const parent = mkdtempSync(join(tmpdir(), 'vela-dist-'));
  mkdirSync(join(parent, 'dist'));
  writeFileSync(join(parent, 'dist', 'stale.html'), 'old');
  await buildSite({ outDir: join(parent, 'dist') });
  assert.deepEqual(readdirSync(parent), ['dist']);
  assert.ok(!existsSync(join(parent, 'dist', 'stale.html')));
});

test('the share image is an absolute URL', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
  const contentDir = contentCopy((dir) => editJson(dir, 'site.json', (site) => {
    site.seo.image = { src: '/assets/img/hero.jpg', alt: 'Vela Dental', width: 1200, height: 628 };
    return site;
  }));
  await buildSite({ contentDir, outDir });
  assert.match(readFileSync(join(outDir, 'index.html'), 'utf8'), /<meta property="og:image" content="https:\/\/demovela\.vercel\.app\/assets\/img\/hero\.jpg">/);
});

// Pure check, tested directly: never point a real build at the project folder in a test.
test('the output folder may never be the project, a parent of it, or hold the content', () => {
  const contentDir = join(ROOT, 'content');
  for (const outDir of [ROOT, dirname(ROOT), contentDir, join(ROOT, 'src')]) {
    assert.throws(() => assertSafeOutDir({ outDir, root: ROOT, contentDir }), /not a safe output folder/);
  }
  assert.doesNotThrow(() => assertSafeOutDir({ outDir: join(ROOT, 'dist'), root: ROOT, contentDir }));
  assert.doesNotThrow(() => assertSafeOutDir({ outDir: join(tmpdir(), 'x', 'dist'), root: ROOT, contentDir }));
});

test('the CLI rejects malformed options instead of silently using defaults', () => {
  for (const args of [['--out=elsewhere'], ['--content']]) {
    const run = spawnSync(process.execPath, [join(ROOT, 'tools/build.mjs'), ...args], { encoding: 'utf8' });
    assert.equal(run.status, 1, `expected refusal for ${args.join(' ')}`);
  }
});

test('vercel.json sends basic security headers', () => {
  const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  const headers = Object.fromEntries((config.headers?.[0]?.headers ?? []).map((h) => [h.key, h.value]));
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
});

test('make-data.py refuses to overwrite content without --force', (t) => {
  const python = ['python', 'py', 'python3'].find((cmd) => spawnSync(cmd, ['--version']).status === 0);
  if (!python) return t.skip('Python not installed');
  const before = readFileSync(join(ROOT, 'content/services.json'), 'utf8');
  const run = spawnSync(python, ['tools/make-data.py'], { cwd: ROOT, encoding: 'utf8' });
  assert.notEqual(run.status, 0);
  assert.match(run.stdout + run.stderr, /--force/);
  assert.equal(readFileSync(join(ROOT, 'content/services.json'), 'utf8'), before);
});
