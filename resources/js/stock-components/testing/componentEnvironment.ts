import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { createTranslator, directionOf } from '@/stock-components/lib/translate';
import { translationSources } from '@/stock-components/lib/translations.generated';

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
        direction: directionOf(changes.locale ?? 'en-GB'),
        translate: createTranslator(changes.locale ?? 'en-GB', stockSources()),
        timeZone: 'Europe/Copenhagen',
        now: new Date('2026-12-03T09:30:00.000Z'),
        location: { path: '/', query: {} },
        ...changes,
    };
}

/** The stock components' own texts, as the translator reads them. */
function stockSources() {
    return Object.fromEntries(Object.entries(translationSources).map(([language, source]) => [language, [source]]));
}
