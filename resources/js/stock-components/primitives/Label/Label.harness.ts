import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { Label } from './index';

/**
 * Test harness for the Label primitive (page-object analogue). Label is a pure
 * presentational component (no role), so the harness reaches the `<label>` for
 * the test and exposes semantic accessors; the test never touches the DOM.
 */
interface LabelHarness extends RenderResult {
    label(): HTMLLabelElement;
    text(): string;
    htmlFor(): string | null;
    /** The required-marker element if present (must be aria-hidden). */
    requiredMarker(): Element | null;
}

function labelApi(utils: RenderResult): LabelHarness {
    const label = () => utils.container.querySelector('label') as HTMLLabelElement;

    return {
        ...utils,
        label,
        text: () => label().textContent?.trim() ?? '',
        htmlFor: () => label().getAttribute('for'),
        requiredMarker: () => label().querySelector('[aria-hidden="true"]'),
    };
}

/**
 * Render a Label with the given props and slot text. `for` is passed as a prop
 * key and falls through onto the `<label>` via $attrs, exactly as a caller wires
 * the association.
 */
export function renderLabel(props: Record<string, unknown> = {}, text = 'Email'): LabelHarness {
    return labelApi(render(Label, { props, slots: { default: () => text } }));
}
