import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { TextInput } from './index';

/**
 * Test harness for the TextInput primitive — the component-test analogue of a
 * Pest page object. Tests talk to THIS, never to the DOM directly, so a restyle
 * (class/markup churn) can't turn a test red. Queries are role-first
 * (getByRole), mirroring the browser-test selector philosophy.
 */
interface TextInputHarness extends RenderResult {
    /** The underlying control, resolved by its accessible role. */
    input(): HTMLInputElement;
    /** aria-invalid === "true" (the attribute is absent when not invalid). */
    isInvalid(): boolean;
    /** aria-required === "true" (absent standalone — no FormField owns it). */
    isRequired(): boolean;
    /** The aria-describedby id list, or null when none. */
    describedBy(): string | null;
    /** The control's resolved id. */
    id(): string;
}

/**
 * Mount a standalone TextInput (no FormField wrapper) with the given props.
 * Extra props fall through onto the inner <input> via $attrs, exactly as a
 * caller would pass `type`, `placeholder`, etc.
 */
export function renderTextInput(props: Record<string, unknown> = {}): TextInputHarness {
    const utils = render(TextInput, { props: props });
    // Scope to this render's own container so a test can mount several instances
    // without getByRole matching across all of them.
    const input = () => within(utils.container as HTMLElement).getByRole('textbox') as HTMLInputElement;

    return {
        ...utils,
        input,
        isInvalid: () => input().getAttribute('aria-invalid') === 'true',
        isRequired: () => input().getAttribute('aria-required') === 'true',
        describedBy: () => input().getAttribute('aria-describedby'),
        id: () => input().id,
    };
}
