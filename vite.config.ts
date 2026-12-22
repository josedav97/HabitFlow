import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

async function collectFiles(directory: string, prefix = ''): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(path.join(directory, entry.name), relative)));
    } else {
      files.push(relative);
    }
  }
  return files.sort();
}

/**
 * Genera `sw.js` al compilar con la lista exacta de recursos de `dist` para
 * que la PWA pueda precargar el shell completo y funcionar sin conexión.
 */
function pwaServiceWorkerPlugin(): Plugin {
  let base = '/';
  let outDir = 'dist';

  return {
    name: 'habiflow-pwa-service-worker',
    apply: 'build',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const template = await readFile(
        fileURLToPath(new URL('./pwa/service-worker.js', import.meta.url)),
        'utf8',
      );
      const files = (await collectFiles(outDir)).filter((file) => file !== 'sw.js');
      const urls = Array.from(new Set([base, ...files.map((file) => `${base}${file}`)]));
      const version = createHash('sha256').update(urls.join('|')).digest('hex').slice(0, 12);
      const source = template
        .replace('__PRECACHE_URLS__', JSON.stringify(urls, null, 2))
        .replace('__CACHE_VERSION__', JSON.stringify(version))
        .replace('__APP_SHELL__', JSON.stringify(`${base}index.html`));
      await writeFile(path.join(outDir, 'sw.js'), source, 'utf8');
    },
  };
}

export default defineConfig(({ command, isPreview }) => ({
  // En GitHub Pages el proyecto se sirve en /HabitFlow/; en desarrollo, en la raíz.
  // La vista previa de la build de producción también usa la base publicada.
  base: command === 'build' || isPreview ? '/HabitFlow/' : '/',
  plugins: [react(), tailwindcss(), pwaServiceWorkerPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
}));
