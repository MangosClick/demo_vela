// Turns validated content into the site's pages: [{ path, html }].
import { head, header, footer, modal, foot } from '../src/views/layout.mjs';
import { homePage } from '../src/views/home.mjs';
import { servicePage } from '../src/views/service.mjs';
import { legalPage } from '../src/views/legal.mjs';

/** `siteUrl` (from cms.config.json) makes share-image URLs absolute, as social sites require. */
export function renderPages(content, { siteUrl = '' } = {}) {
  const { site, home, team, services, legal } = content;
  const shell = (meta, body) =>
    head(site, { ...meta, siteUrl }) + header(site, meta) + body + footer(site, meta) + modal(site, services, team) + foot();
  return [
    { path: 'index.html', html: shell({ home: true, seo: home.seo, preload: home.hero.image.src }, homePage(content)) },
    ...services.map((s) => ({ path: `services/${s.slug}/index.html`, html: shell({ seo: s.seo }, servicePage(s, content)) })),
    { path: 'terms/index.html', html: shell({ seo: legal.terms.seo }, legalPage(legal.terms, content)) },
    { path: 'privacy/index.html', html: shell({ seo: legal.privacy.seo }, legalPage(legal.privacy, content)) },
  ];
}

/** Public URL of a page path: "services/veneers/index.html" → "https://…/services/veneers/". */
export const pageUrl = (siteUrl, path) => `${siteUrl.replace(/\/+$/, '')}/${path.replace(/index\.html$/, '')}`;
