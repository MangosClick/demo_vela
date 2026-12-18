// View helpers: escaping, accent headings, images and derived links (run: npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, escBr, img, accentHeading, telHref, navHref, stars, ifText } from '../src/views/lib.mjs';
import { head } from '../src/views/layout.mjs';

test('stars clamps to a number between 0 and 5 (never prints its raw input)', () => {
  assert.ok(!stars('4"><script>x</script>').includes('<script>'));
  assert.match(stars(7), /aria-label="5 out of 5 stars"/);
  assert.match(stars(4.5), /aria-label="4.5 out of 5 stars"/);
});

test('views refuse unsafe links and image locations even if validation were bypassed', () => {
  assert.throws(() => navHref('javascript:alert(1)', { home: true }));
  assert.throws(() => navHref('//evil.example', { home: false }));
  assert.throws(() => img({ src: 'https://evil.example/x.jpg', alt: '' }));
  assert.throws(() => img({ src: '/assets/img/../../x.jpg', alt: '' }));
});

const classes = { indentClass: 'indent', serifClass: 'serif' };

test('esc escapes HTML-significant characters for text and double-quoted attributes', () => {
  assert.equal(esc('a & b < c > "d"'), 'a &amp; b &lt; c &gt; &quot;d&quot;');
});

test('escBr escapes first, then turns line breaks into <br>', () => {
  assert.equal(escBr('Your Smile,\nOur <b>Commitment'), 'Your Smile,<br>Our &lt;b&gt;Commitment');
});

test('accentHeading renders the lead and serif phrases by segments', () => {
  const html = accentHeading(
    { text: 'Aesthetic dentistry focuses on enhancing the appearance', lead: 'Aesthetic', serif: ['on enhancing the appearance'] },
    classes,
  );
  assert.equal(html, '<span class="indent">Aesthetic</span> dentistry focuses <span class="serif">on enhancing the appearance</span>');
});

test('accentHeading marks several phrases in text order', () => {
  const html = accentHeading({ text: 'Our team of skilled people gives personal care.', lead: 'Our team', serif: ['personal care', 'skilled people'] }, classes);
  assert.equal(html, '<span class="indent">Our team</span> of <span class="serif">skilled people</span> gives <span class="serif">personal care</span>.');
});

test('accentHeading falls back to plain text when the lead is not the start (no crash)', () => {
  assert.equal(accentHeading({ text: 'Veneers shape smiles', lead: 'Crowns', serif: [] }, classes), 'Veneers shape smiles');
});

test('accentHeading never lets a phrase corrupt markup or act as a replace token', () => {
  const html = accentHeading({ text: 'A span and a$&b <i>', lead: '', serif: ['span', 'a$&b'] }, classes);
  assert.equal(html, 'A <span class="serif">span</span> and <span class="serif">a$&amp;b</span> &lt;i&gt;');
});

test('img escapes src and alt and keeps the template size', () => {
  const html = img({ src: '/assets/img/x.jpg', alt: 'Say "hi"', width: 10, height: 10 }, { w: 240, h: 240 });
  assert.equal(html, '<img class="cover" src="/assets/img/x.jpg" alt="Say &quot;hi&quot;" width="240" height="240" loading="lazy" decoding="async">');
});

test('img can blank the alt text for decorative uses', () => {
  assert.match(img({ src: '/assets/img/x.jpg', alt: 'Veneers' }, { alt: '' }), /alt=""/);
});

test('telHref keeps only digits and a leading plus', () => {
  assert.equal(telHref('+1 (555) 014-2290'), '+15550142290');
});

test('navHref prefixes only same-page anchors on inner pages', () => {
  assert.equal(navHref('#about', { home: false }), '/#about');
  assert.equal(navHref('#about', { home: true }), '#about');
  assert.equal(navHref('https://maps.example/x', { home: false }), 'https://maps.example/x');
  assert.equal(navHref('/terms/', { home: false }), '/terms/');
});

// O4 / F-S1: the share image is a site image too, whatever the schema lets through.
const SITE = { seo: { title: 'Vela Dental', description: 'Dentist.' } };
const shareImage = (src) => head(SITE, { seo: { image: { src, alt: '' } }, siteUrl: 'https://demovela.vercel.app' });

test('head refuses a share image outside /assets/img/', () => {
  for (const src of ['@evil.example/p.png', 'https://evil.example/p.png', '/assets/img/../../x.png', '//evil.example/p.png']) {
    assert.throws(() => shareImage(src), /outside \/assets\/img\//, src);
  }
  assert.match(shareImage('/assets/img/hero.jpg'), /<meta property="og:image" content="https:\/\/demovela\.vercel\.app\/assets\/img\/hero\.jpg">/);
});

// F-C6: a cleared optional field renders nothing (no empty animated element, no stray space).
test('ifText renders only filled optional text', () => {
  const span = (v) => ` <span>${esc(v)}</span>`;
  assert.equal(ifText('Care', span), ' <span>Care</span>');
  for (const empty of [undefined, null, '', '   ', '\n']) assert.equal(ifText(empty, span), '');
});

test('the hero preload is a site image too', () => {
  assert.throws(() => head(SITE, { preload: 'https://evil.example/x.jpg' }), /outside \/assets\/img\//);
  assert.match(head(SITE, { preload: '/assets/img/hero.jpg' }), /<link rel="preload" as="image" href="\/assets\/img\/hero\.jpg"/);
});

test('navHref refuses a slash followed by whitespace (browsers strip it to //host)', () => {
  for (const href of ['/\t/evil.example', '/\n/evil.example', '/ /evil.example']) assert.throws(() => navHref(href, { home: true }), JSON.stringify(href));
});
