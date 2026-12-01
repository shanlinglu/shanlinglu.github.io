import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { createMemeHandler } from './boardgame-meme-api.mjs';

export default async function previewBoardgameMeme({ root, outDir, base, host, port, headers, allowedHosts }) {
  const directory = fileURLToPath(root);
  const server = await preview({
    configFile: false,
    root: directory,
    base,
    appType: 'mpa',
    build: { outDir: fileURLToPath(outDir) },
    preview: { host: host ?? true, port, headers, allowedHosts },
    plugins: [{
      name: 'boardgame-meme-preview',
      configurePreviewServer(vite) { vite.middlewares.use(createMemeHandler(directory)); },
    }],
  });
  server.printUrls();
  return {
    host,
    port: server.httpServer.address().port,
    stop: () => server.close(),
    closed: async () => { await once(server.httpServer, 'close'); },
  };
}
