import {defineConfig} from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL is set in Vercel once the production domain exists.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://sumo-web.vercel.app',
  integrations: [sitemap()],
});
