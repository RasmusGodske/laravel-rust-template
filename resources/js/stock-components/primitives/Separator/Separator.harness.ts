import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { SeparatorOrientation } from './Separator.vue';
import { Separator } from './index';

/**
 * Test harness for the Separator primitive — the component-test analogue of a
 * Pest page object. A decorative separator carries no role, so the harness
 * exposes the rendered root element directly; when `decorative` is false it can
 * be queried by its `separator` role. Tests assert behaviour/aria, never classes.
 */
interface SeparatorHarness extends RenderResult {
    root(): HTMLElement;
}

interface SeparatorOptions {
    orientation?: SeparatorOrientation;
    decorative?: boolean;
    class?: string;
}

function separatorApi(utils: RenderResult): SeparatorHarness {
    const root = () => utils.container.firstElementChild as HTMLElement;
    return { ...utils, root };
}

/** Render a Separator with the given props. */
export function renderSeparator(options: SeparatorOptions = {}): SeparatorHarness {
    const { orientation, decorative, class: cls } = options;
    return separatorApi(
        render(Separator, {
            props: {
                ...(orientation !== undefined && { orientation }),
                ...(decorative !== undefined && { decorative }),
                ...(cls !== undefined && { class: cls }),
            },
        }),
    );
}
