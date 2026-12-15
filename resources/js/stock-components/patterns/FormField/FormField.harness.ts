import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from './index';

/**
 * Test harness for the FormField pattern — the component-test analogue of a
 * Pest page object. It mounts a FormField wrapping a real TextInput in the
 * default slot, so the tests exercise the actual provide/inject contract (the
 * thing that breaks silently) rather than a stand-in.
 *
 * Tests talk to THIS, never to the DOM, and query role/label-first — so a
 * restyle can't turn a test red.
 */

/** Props forwarded to the FormField under test. `label` defaults to "Email". */
interface FormFieldProps {
    label?: string;
    required?: boolean;
    hint?: string;
    error?: string | string[];
    id?: string;
}

interface FormFieldHarness extends RenderResult {
    /** The wrapped control, resolved by accessible role. */
    input(): HTMLInputElement;
    /** The control found via its <label> text — proves label↔input association. */
    inputByLabel(label?: string): HTMLInputElement;
    /** aria-invalid === "true" on the control (driven by the field's error state). */
    isInvalid(): boolean;
    /** aria-required === "true" on the control (driven by the field's `required`). */
    isRequired(): boolean;
    /** The control's aria-describedby id list, or null when none. */
    describedBy(): string | null;
    /** The visible error message via its role="alert", or null when none. */
    errorText(): string | null;
    /** The control's resolved id (the id FormField generated/injected). */
    id(): string;
}

const DEFAULT_LABEL = 'Email';

/**
 * Mount a single FormField + TextInput. The control receives NO props from the
 * harness — all wiring must flow through provide/inject, exactly as in app code.
 */
export function renderFieldWithInput(props: FormFieldProps = {}): FormFieldHarness {
    const utils = render(FormField, {
        props: { label: DEFAULT_LABEL, ...props },
        slots: { default: () => h(TextInput) },
    });

    // Scope to this render's own container so a test can mount several instances
    // without queries matching across all of them.
    const view = within(utils.container as HTMLElement);
    const input = () => view.getByRole('textbox') as HTMLInputElement;
    const alert = () => view.queryByRole('alert');

    return {
        ...utils,
        input,
        inputByLabel: (label = DEFAULT_LABEL) => view.getByLabelText(label) as HTMLInputElement,
        isInvalid: () => input().getAttribute('aria-invalid') === 'true',
        isRequired: () => input().getAttribute('aria-required') === 'true',
        describedBy: () => input().getAttribute('aria-describedby'),
        errorText: () => alert()?.textContent?.trim() ?? null,
        id: () => input().id,
    };
}

/**
 * Mount two independent FormField + TextInput pairs (labelled "First" and
 * "Second") to assert id uniqueness across instances. Returns both controls,
 * resolved by accessible role.
 */
export function renderTwoFields(): { inputs: HTMLInputElement[] } & RenderResult {
    const utils = render({
        components: { FormField, TextInput },
        render: () =>
            h('div', [
                h(FormField, { label: 'First' }, { default: () => h(TextInput) }),
                h(FormField, { label: 'Second' }, { default: () => h(TextInput) }),
            ]),
    });

    return {
        ...utils,
        inputs: within(utils.container as HTMLElement).getAllByRole('textbox') as HTMLInputElement[],
    };
}
