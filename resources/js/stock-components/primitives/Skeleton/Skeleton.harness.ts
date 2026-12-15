import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { Skeleton } from './index';

/**
 * Test harness for the Skeleton primitive — the component-test analogue of a
 * Pest page object. Skeleton is a decorative, contentless placeholder, so the
 * harness exposes the rendered root element directly. Tests assert
 * behaviour/aria, never classes.
 */
interface SkeletonHarness extends RenderResult {
    box(): HTMLElement;
}

interface SkeletonOptions {
    class?: string;
}

function skeletonApi(utils: RenderResult): SkeletonHarness {
    const box = () => utils.container.firstElementChild as HTMLElement;
    return { ...utils, box };
}

/** Render a Skeleton with the given sizing class. */
export function renderSkeleton(options: SkeletonOptions = {}): SkeletonHarness {
    const { class: cls } = options;
    return skeletonApi(
        render(Skeleton, {
            props: {
                ...(cls !== undefined && { class: cls }),
            },
        }),
    );
}
