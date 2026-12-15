import { render } from '@testing-library/vue';
import type { Component } from 'vue';
import { desktopEnvironment } from './componentEnvironment';

/**
 * Renders one page in several languages, side by side: the same component with the same data in an environment per language.
 * Returns the container of each, by language tag, so a test can read both (or a person can look at them in a harness).
 */
export function inLanguages(page: Component, props: Record<string, unknown>, languages: string[]) {
    const containers: Record<string, HTMLElement> = {};
    for (const locale of languages) {
        const { container } = render(page, {
            props: { ...props, componentEnvironment: desktopEnvironment({ locale }) },
        });
        containers[locale] = container as HTMLElement;
    }
    return containers;
}
