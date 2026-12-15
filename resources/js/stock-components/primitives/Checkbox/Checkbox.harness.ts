import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { Checkbox } from './index';

/**
 * Test harness for the Checkbox primitive (page-object analogue). Tests talk to
 * this, never the DOM; queries are role-first (`checkbox`).
 */
interface CheckboxHarness extends RenderResult {
    box(): HTMLElement;
    isChecked(): boolean;
    toggle(): Promise<void>;
    isInvalid(): boolean;
    isRequired(): boolean;
    describedBy(): string | null;
    id(): string;
}

function checkboxApi(utils: RenderResult): CheckboxHarness {
    // Scope to this render's own container so a test can mount several instances
    // without getByRole matching across all of them.
    const box = () => within(utils.container as HTMLElement).getByRole('checkbox');

    return {
        ...utils,
        box,
        isChecked: () => box().getAttribute('aria-checked') === 'true',
        toggle: () => fireEvent.click(box()),
        isInvalid: () => box().getAttribute('aria-invalid') === 'true',
        isRequired: () => box().getAttribute('aria-required') === 'true',
        describedBy: () => box().getAttribute('aria-describedby'),
        id: () => box().id,
    };
}

/** Standalone Checkbox (no FormField). */
export function renderCheckbox(props: Record<string, unknown> = {}): CheckboxHarness {
    return checkboxApi(render(Checkbox, { props: props }));
}

/** Checkbox wired inside a FormField, to assert the injected contract. */
export function renderCheckboxInField(fieldProps: Record<string, unknown> = {}): CheckboxHarness {
    return checkboxApi(
        render(FormField, {
            props: { label: 'Agree to terms', ...fieldProps },
            slots: { default: () => h(Checkbox) },
        }),
    );
}
