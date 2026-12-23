import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import laravel from 'laravel-vite-plugin';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/**
 * A library that finds the global object with `new Function('return this')()` (core-js's shim, webpack's UMD wrapper: `vuedraggable`, under the stock
 * Sortable that a `DataTable` brings in) is told it is `globalThis`. The app's policy has no `unsafe-eval`, and a blocked `Function` is reported to the
 * console as a violation even when the library catches the error. The policy stays as it is.
 */
const withoutEval = (): Plugin => ({
    name: 'without-eval',
    enforce: 'pre',
    transform(code, id) {
        const shim = /(?:new\s+)?Function\((['"])return this\1\)\(\)/g;
        if (!id.includes('/node_modules/') || !shim.test(code)) return null;
        return { code: code.replace(shim, 'globalThis'), map: null };
    },
});

export default defineConfig({
    plugins: [
        // Not under Vitest: the plugin removes `public/hot` when it exits, which would break the running dev app.
        ...(process.env.VITEST
            ? []
            : [
                  laravel({
                      input: 'resources/js/app.ts',
                      refresh: ['resources/views/**'],
                      // The Rust server uses HTTP by default.
                      detectTls: false,
                  }),
              ]),
        withoutEval(),
        vue(),
        tailwindcss(),
    ],
    resolve: {
        alias: { '@': fileURLToPath(new URL('./resources/js', import.meta.url)) },
    },
    server: {
        host: '0.0.0.0',
        // The address a browser uses: the dev container forwards this port to the machine the browser runs on.
        origin: `http://localhost:${process.env.VITE_PORT ?? 5173}`,
        // The page is served by the app, on another port: let it load the dev server's modules.
        cors: { origin: [process.env.APP_URL ?? 'http://localhost:8000', 'http://127.0.0.1:8000'] },
        // The app writes to storage/ and Cargo to target/: neither is a change to the frontend.
        watch: { ignored: ['**/storage/**', '**/target/**'] },
    },
    test: {
        environment: 'happy-dom',
        setupFiles: ['resources/js/domain-components/modules/support/modules/testing/vitest.setup.ts'],
        include: ['resources/js/**/*.test.ts', 'harness/**/*.vitest.ts'],
    },
});
