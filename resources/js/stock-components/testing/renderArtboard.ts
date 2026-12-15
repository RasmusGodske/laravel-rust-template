import { vi } from 'vitest';
import { render } from '@testing-library/vue';
import { nextTick } from 'vue';
import type { Component } from 'vue';

/** How long an artboard may keep working after its first render (timers, observers, deferred imports) before it counts as settled. */
const SETTLE_MILLISECONDS = 150;

/**
 * Renders an artboard and lets it settle, and returns everything that went wrong on the way, not only at the first render:
 * Vue's error and warning handlers, errors thrown in timers and promises that nobody awaited, and `console.error`/`console.warn`.
 * A crash that shows "a moment after the first render" is found here, which a check straight after `render()` misses.
 */
export async function renderArtboardAndSettle(artboard: Component, global: Record<string, unknown> = {}) {
    const problems: string[] = [];
    const note = (kind: string, value: unknown) =>
        problems.push(`${kind}: ${value instanceof Error ? (value.stack ?? value.message) : String(value)}`);

    const onError = (event: ErrorEvent) => note('uncaught error', event.error ?? event.message);
    const onRejection = (event: PromiseRejectionEvent) => note('unhandled rejection', event.reason);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    const warnings = vi.spyOn(console, 'warn').mockImplementation((...parts) => note('console.warn', parts.join(' ')));
    const errors = vi.spyOn(console, 'error').mockImplementation((...parts) => note('console.error', parts.join(' ')));

    try {
        const view = render(artboard, {
            global: {
                ...global,
                config: {
                    errorHandler: (error: unknown, _instance: unknown, info: string) => note(`Vue error (${info})`, error),
                    warnHandler: (message: string) => note('Vue warning', message),
                },
            },
        });
        await nextTick();
        await new Promise(resolve => setTimeout(resolve, SETTLE_MILLISECONDS));
        await nextTick();
        return { view, problems };
    } finally {
        window.removeEventListener('error', onError);
        window.removeEventListener('unhandledrejection', onRejection);
        warnings.mockRestore();
        errors.mockRestore();
    }
}
