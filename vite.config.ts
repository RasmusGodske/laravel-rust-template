import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import laravel from 'laravel-vite-plugin';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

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
