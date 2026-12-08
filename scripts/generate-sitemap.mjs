import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const HOSTNAME = (process.env.SITE_URL || 'https://beatzconnection.vercel.app').replace(/\/+$/, '');
const LASTMOD = new Date().toISOString().split('T')[0];

const ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/features', changefreq: 'weekly', priority: '0.8' },
  { path: '/download', changefreq: 'weekly', priority: '0.9' },
];

const urls = ROUTES.map(
  ({ path, changefreq, priority }) => `  <url>
    <loc>${HOSTNAME}${path}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

const outPath = resolve(process.cwd(), 'public', 'sitemap.xml');
writeFileSync(outPath, xml, 'utf8');
console.log(`Generated ${outPath} for ${HOSTNAME}`);
