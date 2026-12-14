// Build the site's *.html (repo root) from src/views + src/data. Run: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { head, header, footer, modal, foot } from '../src/views/layout.mjs';
import { homePage } from '../src/views/home.mjs';
import { servicePage } from '../src/views/service.mjs';
import { legalPage } from '../src/views/legal.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (name) => JSON.parse(readFileSync(join(root, 'src/data', name), 'utf8'));
const site = readJson('site.json');
const services = readJson('services.json');
const legal = readJson('legal.json');

const page = (meta, body) => head(site, meta) + header(site, meta) + body + footer(site, meta) + modal(site, services) + foot();

const write = (rel, html) => {
  const out = join(root, rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log('built', rel);
};

write('index.html', page({
  home: true, preload: 'hero.jpg',
  desc: `${site.brand}: professional dental care that ensures your comfort and well-being. Book an appointment today.`,
}, homePage(site, services)));

for (const s of services) {
  write(`services/${s.slug}/index.html`, page({ title: s.name, desc: `${s.name} at ${site.brand}. ${s.tagline}.` }, servicePage(s)));
}

write('terms/index.html', page({ title: 'Terms and Conditions', desc: `Terms and conditions for ${site.brand}.` }, legalPage(legal.terms)));
write('privacy/index.html', page({ title: 'Privacy Policy', desc: `How ${site.brand} collects and protects your data.` }, legalPage(legal.privacy)));
