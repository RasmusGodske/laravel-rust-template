import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { collectSources, createTranslator, directionOf } from '@/stock-components/lib/translate';
import * as stockTranslations from '@/stock-components/lib/translations.generated';

const moduleTranslations = import.meta.glob<{ translationSources: Record<string, string> }>(
    '@/domain-components/modules/**/generated/translations.ts',
    { eager: true },
);
/** The texts of every module and the stock components, as the app's root reads them. */
const sources = collectSources({ ...moduleTranslations, stock: stockTranslations });

/** A fixed environment for fixtures and tests: a desktop, a mouse, a frozen clock. */
export function desktopEnvironment(overrides: Partial<ComponentEnvironment> = {}): ComponentEnvironment {
    return {
        width: 1280,
        height: 800,
        orientation: 'landscape',
        input: 'pointer',
        theme: 'light',
        viewport: null,
        viewportCoversWindow: false,
        safeAreas: { top: 0, right: 0, bottom: 0, left: 0 },
        reducedMotion: false,
        formFactor: 'desktop',
        runtime: 'web',
        locale: 'en-GB',
        direction: directionOf(overrides.locale ?? 'en-GB'),
        translate: createTranslator(overrides.locale ?? 'en-GB', sources),
        timeZone: 'UTC',
        now: new Date('2026-01-15T12:00:00Z'),
        location: { path: '/', query: {} },
        ...overrides,
    };
}

/** A fixed phone: narrow, touch, portrait. */
export function phoneEnvironment(overrides: Partial<ComponentEnvironment> = {}): ComponentEnvironment {
    return desktopEnvironment({
        width: 390,
        height: 844,
        orientation: 'portrait',
        input: 'touch',
        formFactor: 'phone',
        ...overrides,
    });
}
