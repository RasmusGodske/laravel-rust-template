import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

/**
 * A stand-in environment for tests and guides that render a component without a `ComponentEnvironmentRoot`: a desktop
 * with a pointer, the clock stopped, and `document.body` as the viewport (so an overlay opens where a test queries with
 * `screen`). `changes` replaces fields.
 */
export function createComponentEnvironment(changes: Partial<ComponentEnvironment> = {}): ComponentEnvironment {
    return {
        width: 1280,
        height: 800,
        orientation: 'landscape',
        input: 'pointer',
        theme: 'light',
        viewport: typeof document === 'undefined' ? null : document.body,
        viewportCoversWindow: false,
        safeAreas: { top: 0, right: 0, bottom: 0, left: 0 },
        reducedMotion: false,
        formFactor: 'desktop',
        runtime: 'web',
        locale: 'en-GB',
        timeZone: 'Europe/Copenhagen',
        now: new Date('2026-12-03T09:30:00.000Z'),
        location: { path: '/', query: {} },
        ...changes,
    };
}
