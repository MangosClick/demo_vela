// Build from content: validation first, then pages, static files, sitemap and robots (run: npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertSafeOutDir, buildSite, ContentError, parseSiteUrl, removeQuietly, sitemap, swapInto } from '../tools/build.mjs';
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

// ---- ECC audit, batch F (2026-12-18) ----

const freshOut = () => join(mkdtempSync(join(tmpdir(), 'vela-dist-')), 'dist');
const withPrevious = (outDir) => {
  mkdirSync(outDir);
  writeFileSync(join(outDir, 'index.html'), 'previous build');
};

// F-C6: cleared optional fields leave no empty animated element, empty serif span or stray <br>.
test('cleared optional fields render nothing', async () => {
  const outDir = freshOut();
  const contentDir = contentCopy((dir) => {
    editJson(dir, 'site.json', (site) => { delete site.tagline; return site; });
    editJson(dir, 'home.json', (home) => {
      home.services.sub = '';
      delete home.why.sub;
      delete home.testimonials.serif;
      home.testimonials.sub = '';
      return home;
    });
    editJson(dir, 'shared.json', (shared) => {
      delete shared.servicePage.stagesSub;
      shared.servicePage.testimonials.serif = '';
      delete shared.servicePage.testimonials.sub;
      return shared;
    });
    editJson(dir, 'legal.json', (legal) => {
      delete legal.terms.serif;
      delete legal.terms.blocks[0].caption;
      return legal;
    });
  });
  await buildSite({ contentDir, outDir });
  for (const page of ['index.html', 'services/veneers/index.html', 'terms/index.html']) {
    const html = readFileSync(join(outDir, page), 'utf8');
    assert.doesNotMatch(html, /<span class="t-[a-z0-9]+-serif"><\/span>/, page);
    assert.doesNotMatch(html, /<p[^>]*data-reveal="[a-z]+"[^>]*><\/p>/, page);
    assert.doesNotMatch(html, /<p class="t-b1"><\/p>/, page);
    assert.doesNotMatch(html, /<br><\/h2>/, page);
    assert.doesNotMatch(html, / <\/h1>/, page);
  }
});

// O4 / F-S1: a page's seo group only holds known fields, so an unchecked share image is refused.
test('a share image on a service page is refused by validation', async () => {
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    list[1].seo.image = { src: '@evil.example/p.png', alt: '', width: 1, height: 1 };
    return list;
  }));
  await assert.rejects(buildSite({ contentDir, outDir: freshOut() }), (error) => {
    assert.ok(error instanceof ContentError);
    assert.match(error.message, /veneers › seo › image: is not a field the CMS knows/);
    return true;
  });
});

// F-S4 / F-C7: site.url comes from cms.config.json and goes into the sitemap, robots and og:image.
test('site.url must be a plain https origin', () => {
  assert.equal(parseSiteUrl('https://demovela.vercel.app'), 'https://demovela.vercel.app');
  assert.equal(parseSiteUrl('https://demovela.vercel.app/'), 'https://demovela.vercel.app');
  assert.equal(parseSiteUrl('https://vela.example:8443'), 'https://vela.example:8443');
  for (const bad of [undefined, 42, '', 'http://vela.example', 'https://vela.example/path', 'https://a.example/?x=<y>',
    'https://user@vela.example', 'https://localhost', 'https://vela.example:99999', 'javascript:alert(1)']) {
    assert.throws(() => parseSiteUrl(bad), /cms\.config\.json › site\.url/, String(bad));
  }
});

test('sitemap entries are XML-escaped', () => {
  assert.match(sitemap('https://vela.example', ['a&b/index.html']), /<loc>https:\/\/vela\.example\/a&amp;b\/<\/loc>/);
});

// F-C3: --out deletes the folder it replaces, so it must be a build folder or nothing yet.
test('the output folder outside the project must be named dist*, missing or empty', () => {
  const contentDir = join(ROOT, 'content');
  const parent = mkdtempSync(join(tmpdir(), 'vela-out-'));
  const other = join(parent, 'other-project');
  mkdirSync(other);
  writeFileSync(join(other, 'README.md'), 'not a build');
  assert.throws(() => assertSafeOutDir({ outDir: other, root: ROOT, contentDir }), /not a safe output folder/);
  const empty = join(parent, 'site-out');
  mkdirSync(empty);
  assert.doesNotThrow(() => assertSafeOutDir({ outDir: empty, root: ROOT, contentDir }));
  assert.doesNotThrow(() => assertSafeOutDir({ outDir: join(parent, 'not-yet'), root: ROOT, contentDir }));
});

test('on Windows, a differently cased path to the project is still the project', (t) => {
  if (process.platform !== 'win32') return t.skip('Windows paths only');
  const contentDir = join(ROOT, 'content');
  const flipped = ROOT.replace(/^[a-z]/i, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).toUpperCase();
  for (const outDir of [flipped, join(flipped, 'SRC'), join(flipped, 'CONTENT')]) {
    assert.throws(() => assertSafeOutDir({ outDir, root: ROOT, contentDir }), /not a safe output folder/, outDir);
  }
});

// F-C4: a typo'd image path or a missing static folder fails the build instead of shipping broken pages.
test('an image that does not exist stops the build and keeps the previous output', async () => {
  const outDir = freshOut();
  withPrevious(outDir);
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    list[1].image.src = '/assets/img/no-such-photo.jpg';
    return list;
  }));
  await assert.rejects(buildSite({ contentDir, outDir }), (error) => {
    assert.equal(error.name, 'BuildError');
    assert.match(error.message, /\/assets\/img\/no-such-photo\.jpg/);
    assert.match(error.message, /services\/veneers\/index\.html/);
    return true;
  });
  assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), 'previous build');
  assert.deepEqual(readdirSync(dirname(outDir)), ['dist']);
});

test('a missing static folder stops the build', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vela-root-'));
  for (const item of ['cms.config.json', 'content.schema.json', 'content', 'assets', 'js', 'favicon.ico']) {
    cpSync(join(ROOT, item), join(root, item), { recursive: true });
  }
  await assert.rejects(buildSite({ root, outDir: join(root, 'dist') }), (error) => {
    assert.equal(error.name, 'BuildError');
    assert.match(error.message, /css/);
    return true;
  });
});

// F-C1: once the new output is in place, failing to delete the old one is only a warning.
test('a locked old output folder does not fail a finished build', () => {
  const parent = mkdtempSync(join(tmpdir(), 'vela-swap-'));
  const outDir = join(parent, 'dist');
  const stage = join(parent, 'dist.tmp-test');
  withPrevious(outDir);
  mkdirSync(stage);
  writeFileSync(join(stage, 'index.html'), 'new build');
  const warnings = [];
  const locked = () => { throw Object.assign(new Error('resource busy or locked'), { code: 'EBUSY' }); };
  assert.doesNotThrow(() => swapInto(stage, outDir, { remove: locked, warn: (m) => warnings.push(m) }));
  assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), 'new build');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /dist\.old-[0-9a-f]+.*EBUSY/);
});

test('.gitignore keeps old and temporary output folders out of git', () => {
  const ignore = readFileSync(join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/);
  for (const line of ['dist/', 'dist.tmp-*/', 'dist.old-*/']) assert.ok(ignore.includes(line), line);
});

// F-C2: cleaning up after a failure never hides the failure itself.
test('removeQuietly reports a failed removal instead of throwing', () => {
  const failing = () => { throw new Error('EPERM'); };
  assert.match(removeQuietly('x', failing)?.message ?? '', /EPERM/);
  assert.equal(removeQuietly('x', () => {}), undefined);
});

test('an output folder that cannot be written is not blamed on the content', async () => {
  const parent = mkdtempSync(join(tmpdir(), 'vela-file-'));
  const file = join(parent, 'a-file');
  writeFileSync(file, 'x');
  await assert.rejects(buildSite({ outDir: join(file, 'dist') }), (error) => {
    assert.equal(error.name, 'OutputError');
    assert.doesNotMatch(error.message, /from this content/);
    assert.match(error.message, /could not be written/);
    return true;
  });
});

// Batch F re-review: a failed swap leaves nothing behind and never hides its own cause.
test('a swap that fails removes the temporary folder and keeps the previous output', async () => {
  const outDir = freshOut();
  withPrevious(outDir);
  const failingSwap = (stage, out) => swapInto(stage, out, { rename: () => { throw Object.assign(new Error('busy'), { code: 'EBUSY' }); } });
  await assert.rejects(buildSite({ outDir, swap: failingSwap }), (error) => {
    assert.equal(error.name, 'OutputError');
    assert.match(error.message, /EBUSY|busy/);
    return true;
  });
  assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), 'previous build');
  assert.deepEqual(readdirSync(dirname(outDir)), ['dist']);
});

test('if putting the previous output back fails too, both problems are reported', () => {
  const parent = mkdtempSync(join(tmpdir(), 'vela-swap-'));
  const outDir = join(parent, 'dist');
  withPrevious(outDir);
  let calls = 0;
  const rename = (from, to) => {
    calls += 1;
    if (calls === 1) return renameSync(from, to); // dist → dist.old-*
    throw new Error(calls === 2 ? 'stage move failed' : 'restore failed');
  };
  assert.throws(() => swapInto(join(parent, 'dist.tmp-x'), outDir, { rename }), (error) => {
    assert.equal(error.name, 'OutputError');
    assert.match(error.message, /stage move failed/);
    assert.match(error.message, /restore failed/);
    assert.match(error.message, /dist\.old-[0-9a-f]+/);
    return true;
  });
});

// The live host (Vercel, Linux) is case-sensitive, even when this computer is not.
test('an image whose name differs only in case stops the build', async () => {
  const contentDir = contentCopy((dir) => editJson(dir, 'services.json', (list) => {
    list[1].image.src = list[1].image.src.replace(/[^/.]+(?=\.[a-z]+$)/, (name) => name.toUpperCase()); // keep the extension
    return list;
  }));
  await assert.rejects(buildSite({ contentDir, outDir: freshOut() }), (error) => {
    assert.equal(error.name, 'BuildError');
    assert.match(error.message, /services\/veneers\/index\.html/);
    return true;
  });
});

test('--out accepts an existing dist* folder elsewhere and refuses a file', () => {
  const contentDir = join(ROOT, 'content');
  const parent = mkdtempSync(join(tmpdir(), 'vela-out-'));
  const previous = join(parent, 'dist');
  mkdirSync(previous);
  writeFileSync(join(previous, 'index.html'), 'previous build');
  assert.doesNotThrow(() => assertSafeOutDir({ outDir: previous, root: ROOT, contentDir }));
  const file = join(parent, 'notes.txt');
  writeFileSync(file, 'x');
  assert.throws(() => assertSafeOutDir({ outDir: file, root: ROOT, contentDir }), /not a safe output folder/);
});

test('--out refuses a non-empty folder that only starts with "dist"', () => {
  const contentDir = join(ROOT, 'content');
  const parent = mkdtempSync(join(tmpdir(), 'vela-out-'));
  for (const name of ['dist-backup', 'distribution']) {
    const dir = join(parent, name);
    mkdirSync(dir);
    writeFileSync(join(dir, 'keep.txt'), 'not a build');
    assert.throws(() => assertSafeOutDir({ outDir: dir, root: ROOT, contentDir }), /not a safe output folder/, name);
  }
  const project = mkdtempSync(join(tmpdir(), 'vela-proj-'));
  mkdirSync(join(project, 'content'));
  mkdirSync(join(project, 'distfoo'));
  writeFileSync(join(project, 'distfoo', 'keep.txt'), 'x');
  assert.throws(() => assertSafeOutDir({ outDir: join(project, 'distfoo'), root: project, contentDir: join(project, 'content') }), /not a safe output folder/);
});
