import { defineConfig } from 'astro/config';
import workAssets from './scripts/work-assets.mjs';
import boardgameMemeApi from './scripts/boardgame-meme-api.mjs';

export default defineConfig({
  site: 'https://shanlinglu.github.io',
  integrations: [workAssets(), boardgameMemeApi()],
  trailingSlash: 'always',
});
